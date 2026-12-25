"""Counselor case status transitions and decision attestation enqueueing."""

from __future__ import annotations

import hashlib
import logging
from datetime import datetime
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.redaction import prelog_redact
from app.database import get_async_db
from app.domains.mental_health.models import (
    Case,
    CaseNote,
    CaseSeverityEnum,
    CaseStatusEnum,
    Conversation,
    Counselor as CounselorProfile,
)
from app.domains.mental_health.models.autopilot_actions import AutopilotActionType
from app.domains.mental_health.models.quests import AttestationRecord, AttestationStatusEnum
from app.domains.mental_health.services.autopilot_action_service import (
    build_idempotency_key,
    enqueue_action,
    hash_payload,
)
from app.models.user import User
from app.services.compliance_service import record_audit_event

from .helpers import require_counselor
from .schemas import CounselorCaseStatusUpdate

logger = logging.getLogger(__name__)
router = APIRouter()


async def _enqueue_case_decision_attestation(
    *,
    db: AsyncSession,
    case: Case,
    old_status: str,
    new_status: str,
    decision_event: str,
    note_raw: str | None,
    current_user: User,
) -> dict[str, Any]:
    severity_val = case.severity.value if hasattr(case.severity, "value") else str(case.severity)

    linked_user_id: int | None = None
    if case.session_id:
        linked_user_id = (
            await db.execute(
                select(Conversation.user_id)
                .where(Conversation.session_id == case.session_id)
                .limit(1)
            )
        ).scalar_one_or_none()

    note_text = (note_raw or "").strip()
    note_hash = hashlib.sha256(note_text.encode("utf-8")).hexdigest() if note_text else None
    feedback_redacted = prelog_redact(note_text) if note_text else None

    attestation_context = {
        "schema": "aicare.case.decision.v1",
        "attestation_type": "case_decision",
        "decision": decision_event,
        "case_id": str(case.id),
        "status_before": old_status,
        "status_after": new_status,
        "severity": severity_val,
        "session_id": case.session_id,
        "user_hash": case.user_hash,
        "user_id": linked_user_id,
        "counselor_id": current_user.id,
        "feedback_redacted": feedback_redacted,
        "feedback_hash": note_hash,
        "decision_at": datetime.utcnow().isoformat(),
    }

    payload_hash_hex = hash_payload(attestation_context)
    record = AttestationRecord(
        quest_instance_id=None,
        counselor_id=current_user.id,
        hashed_payload=payload_hash_hex,
        status=AttestationStatusEnum.PENDING,
        extra_data={
            **attestation_context,
            "autopilot_linked": True,
        },
    )
    db.add(record)
    await db.flush()

    action_payload = {
        "attestation_record_id": int(record.id),
        "schema": "aicare.case.decision.v1",
        "payload_hash": f"0x{payload_hash_hex}",
        "metadata_uri": "",
        "case_id": str(case.id),
        "session_id": case.session_id,
        "user_hash": case.user_hash,
        "user_id": linked_user_id,
        "decision": decision_event,
        "anonymized_result": f"case_{severity_val}_{decision_event}",
        "feedback_redacted": feedback_redacted,
    }

    action = await enqueue_action(
        db,
        action_type=AutopilotActionType.publish_attestation,
        risk_level=severity_val,
        idempotency_key=build_idempotency_key(
            f"case-decision-attestation:{case.id}:{old_status}:{new_status}:{record.id}"
        ),
        payload_json=action_payload,
        commit=False,
    )

    extra = dict(record.extra_data or {})
    extra["autopilot_action_id"] = int(action.id)
    record.extra_data = extra

    await record_audit_event(
        db,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="autopilot.case_attestation_queued",
        entity_type="case",
        entity_id=str(case.id),
        extra_data={
            "attestation_record_id": int(record.id),
            "autopilot_action_id": int(action.id),
            "decision": decision_event,
            "severity": severity_val,
        },
    )

    return {
        "record_id": int(record.id),
        "autopilot_action_id": int(action.id),
        "schema": "aicare.case.decision.v1",
        "decision": decision_event,
        "severity": severity_val,
    }


@router.put("/cases/{case_id}/status")
async def update_my_case_status(
    case_id: str,
    payload: CounselorCaseStatusUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """Update the status of a case assigned to the current counselor."""
    profile_query = select(CounselorProfile).where(CounselorProfile.user_id == current_user.id)
    profile = (await db.execute(profile_query)).scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Counselor profile not found")

    case = (await db.execute(select(Case).where(Case.id == case_id))).scalar_one_or_none()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    if case.assigned_to != str(profile.id):
        raise HTTPException(status_code=403, detail="Not authorized for this case")

    valid_statuses = ["in_progress", "resolved", "closed"]
    if payload.status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}",
        )

    old_status = case.status.value if hasattr(case.status, "value") else str(case.status)
    if old_status == "closed":
        raise HTTPException(status_code=400, detail="Cannot change status of closed case")

    if payload.status != "closed":
        valid_transitions: dict[str, list[str]] = {
            "new": ["in_progress"],
            "waiting": ["in_progress"],
            "in_progress": ["resolved"],
            "resolved": ["closed"],
        }
        if payload.status not in valid_transitions.get(old_status, []):
            raise HTTPException(
                status_code=400,
                detail=f"Invalid transition from {old_status} to {payload.status}",
            )

    decision_event: str | None = None
    if old_status in {"new", "waiting"} and payload.status == "in_progress":
        decision_event = "accepted"
    elif old_status in {"new", "waiting"} and payload.status == "closed":
        decision_event = "rejected"

    if decision_event == "rejected" and not (payload.note or "").strip():
        raise HTTPException(
            status_code=400,
            detail="Rejecting a newly assigned case requires justification note",
        )

    case.status = CaseStatusEnum[payload.status]  # type: ignore[assignment]

    if payload.status == "resolved":
        case.resolved_at = datetime.utcnow()
        case.resolution_notes = (payload.resolution_notes or payload.note or "").strip() or None

    if payload.note:
        note = CaseNote(
            case_id=case.id,
            note=f"Status changed to {payload.status}: {payload.note}",
            author_id=current_user.id,
        )
        db.add(note)

    case_attestation: dict[str, Any] | None = None
    if (
        case.severity in {CaseSeverityEnum.critical, CaseSeverityEnum.high}
        and decision_event in {"accepted", "rejected"}
    ):
        case_attestation = await _enqueue_case_decision_attestation(
            db=db,
            case=case,
            old_status=old_status,
            new_status=payload.status,
            decision_event=decision_event,
            note_raw=payload.note,
            current_user=current_user,
        )

    await db.commit()
    await db.refresh(case)

    try:
        from app.services.event_bus import EventType, publish_event

        await publish_event(
            event_type=EventType.CASE_STATUS_CHANGED,
            source_agent="sda",
            data={
                "case_id": str(case.id),
                "old_status": old_status,
                "new_status": payload.status,
                "changed_by": current_user.id,
            },
        )
    except Exception:
        logger.warning("Failed to publish CASE_STATUS_CHANGED for case %s", case.id, exc_info=True)

    response_payload: dict[str, Any] = {
        "case_id": str(case.id),
        "status": case.status.value if hasattr(case.status, "value") else str(case.status),
        "message": f"Status updated to {payload.status}",
    }
    if case_attestation is not None:
        response_payload["case_attestation"] = case_attestation
    return response_payload
