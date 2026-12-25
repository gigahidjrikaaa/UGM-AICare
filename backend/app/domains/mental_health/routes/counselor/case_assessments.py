"""Case risk assessment transparency and latest attestation endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.redaction import prelog_redact
from app.database import get_async_db
from app.domains.mental_health.models import (
    Case,
    Conversation,
    Counselor as CounselorProfile,
)
from app.domains.mental_health.models.assessments import TriageAssessment, UserScreeningProfile
from app.domains.mental_health.models.quests import AttestationRecord
from app.models.user import User

from .helpers import _to_int, _to_str, require_counselor
from .schemas import CounselorCaseAttestationResponse

router = APIRouter()


@router.get("/cases/{case_id}/assessments")
async def get_case_assessments(
    case_id: str,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """Return risk assessment transparency for a counselor case."""
    profile_query = select(CounselorProfile).where(CounselorProfile.user_id == current_user.id)
    profile = (await db.execute(profile_query)).scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Counselor profile not found")

    case = (await db.execute(select(Case).where(Case.id == case_id))).scalar_one_or_none()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    if case.assigned_to != str(profile.id):
        raise HTTPException(status_code=403, detail="Not authorized for this case")

    user_id: int | None = None
    if case.session_id:
        user_id = (
            await db.execute(
                select(Conversation.user_id)
                .where(Conversation.session_id == case.session_id)
                .limit(1)
            )
        ).scalar_one_or_none()

    screening: dict | None = None
    triage_payload: list[dict] = []

    if user_id:
        screening_row = (
            await db.execute(
                select(UserScreeningProfile).where(UserScreeningProfile.user_id == user_id)
            )
        ).scalar_one_or_none()
        if screening_row:
            screening = {
                "overall_risk": screening_row.overall_risk,
                "requires_attention": screening_row.requires_attention,
                "primary_concerns": (screening_row.profile_data or {}).get("primary_concerns", []),
                "protective_factors": (screening_row.profile_data or {}).get(
                    "protective_factors", []
                ),
                "updated_at": (
                    screening_row.updated_at.isoformat() if screening_row.updated_at else None
                ),
            }

        triage_rows = (
            await db.execute(
                select(TriageAssessment)
                .where(TriageAssessment.user_id == user_id)
                .order_by(TriageAssessment.created_at.desc())
                .limit(10)
            )
        ).scalars().all()
        for t in triage_rows:
            assessment_data = t.assessment_data or {}
            diagnostic_notes = assessment_data.get("diagnostic_notes")
            triage_payload.append(
                {
                    "id": t.id,
                    "risk_score": t.risk_score,
                    "confidence_score": t.confidence_score,
                    "severity_level": t.severity_level,
                    "recommended_action": t.recommended_action,
                    "intent": assessment_data.get("intent"),
                    "next_step": assessment_data.get("next_step"),
                    "risk_factors": t.risk_factors,
                    "diagnostic_notes_redacted": (
                        prelog_redact(str(diagnostic_notes)) if diagnostic_notes else None
                    ),
                    "created_at": t.created_at.isoformat() if t.created_at else None,
                }
            )

    return {
        "case_id": str(case.id),
        "session_id": case.session_id,
        "user_hash": case.user_hash,
        "screening_profile": screening,
        "triage_assessments": triage_payload,
    }


@router.get("/cases/{case_id}/latest-attestation", response_model=CounselorCaseAttestationResponse)
async def get_case_latest_attestation(
    case_id: str,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
) -> CounselorCaseAttestationResponse:
    profile_query = select(CounselorProfile).where(CounselorProfile.user_id == current_user.id)
    profile = (await db.execute(profile_query)).scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Counselor profile not found")

    case = (await db.execute(select(Case).where(Case.id == case_id))).scalar_one_or_none()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    if case.assigned_to != str(profile.id):
        raise HTTPException(status_code=403, detail="Not authorized for this case")

    record = (
        await db.execute(
            select(AttestationRecord)
            .where(AttestationRecord.extra_data.op("->>")("case_id") == str(case.id))
            .order_by(AttestationRecord.created_at.desc())
            .limit(1)
        )
    ).scalar_one_or_none()

    if record is None:
        return CounselorCaseAttestationResponse(found=False)

    extra = record.extra_data or {}
    return CounselorCaseAttestationResponse(
        found=True,
        record_id=int(record.id),
        status=record.status.value if hasattr(record.status, "value") else str(record.status),
        schema=_to_str(extra.get("schema")),
        attestation_type=_to_str(extra.get("attestation_type")),
        decision=_to_str(extra.get("decision")),
        feedback_redacted=_to_str(extra.get("feedback_redacted")),
        tx_hash=_to_str(extra.get("tx_hash")),
        chain_id=_to_int(extra.get("chain_id")),
        autopilot_action_id=_to_int(extra.get("autopilot_action_id")),
        created_at=record.created_at.isoformat() if record.created_at else None,
        processed_at=record.processed_at.isoformat() if record.processed_at else None,
    )
