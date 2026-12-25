"""Case creation, auto-assignment, and alert escalation for STA conversation review."""
from __future__ import annotations

import hashlib
import logging
from datetime import datetime, timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)


async def _auto_assign_review_case(
    db: AsyncSession,
    case: Any,
    severity: Any,
    routed_pool: str,
) -> None:
    """Best-effort auto-assignment to peer supporter pool or optimal counselor."""
    try:
        if routed_pool == "peer":
            from app.domains.mental_health.services.peer_support_service import (
                select_supporter_for_assignment,
            )

            supporter_id = await select_supporter_for_assignment(db)
            if supporter_id is not None:
                case.assigned_to = str(supporter_id)
                db.add(case)
                logger.info(
                    "[BACKGROUND] Review case routed to peer pool: case=%s -> supporter=%s",
                    case.id,
                    supporter_id,
                )
                return

            from app.agents.cma.cma_graph import _select_optimal_counselor

            counselor_id = await _select_optimal_counselor(db, severity.value, preferences={})
            if counselor_id is not None:
                case.routed_pool = "counselor"
                case.assigned_to = str(counselor_id)
                db.add(case)
                logger.info(
                    "[BACKGROUND] Peer pool empty, review case fell back to counselor: case=%s -> counselor=%s",
                    case.id,
                    counselor_id,
                )
            return

        from app.agents.cma.cma_graph import _select_optimal_counselor

        counselor_id = await _select_optimal_counselor(db, severity.value, preferences={})
        if counselor_id is not None:
            case.assigned_to = str(counselor_id)
            db.add(case)
            logger.info(
                "[BACKGROUND] Review case auto-assigned: case=%s -> counselor=%s",
                case.id,
                counselor_id,
            )
    except Exception as assign_exc:
        logger.warning(
            "[BACKGROUND] Auto-assignment failed (case stays unassigned for admin triage): %s",
            assign_exc,
        )


async def _publish_review_case_events(
    *,
    case: Any,
    severity: Any,
    user_hash: str,
    session_id: Any,
    conversation_id: Any,
) -> None:
    """Publish CASE_CREATED and optional CASE_ASSIGNED events."""
    from app.services.event_bus import EventType, publish_event

    try:
        event_data = {
            "case_id": str(case.id),
            "severity": severity.value,
            "title": "Conversation review escalation",
            "user_hash": user_hash,
            "session_id": session_id,
            "conversation_id": str(conversation_id or ""),
        }
        await publish_event(
            event_type=EventType.CASE_CREATED,
            source_agent="sta",
            data=event_data,
        )
        if case.assigned_to:
            await publish_event(
                event_type=EventType.CASE_ASSIGNED,
                source_agent="sta",
                data={
                    "case_id": str(case.id),
                    "assigned_to": case.assigned_to,
                    "is_reassignment": False,
                },
            )
    except Exception as event_exc:
        logger.error(
            "[BACKGROUND] Case events failed (case still created): %s",
            event_exc,
        )


async def _send_escalation_alert(
    *,
    db: AsyncSession,
    case: Any,
    user_id: Any,
    conversation_id: Any,
    session_id: Any,
    assessment: Any,
    risk: str,
) -> None:
    """Create counselor/admin alert and push SSE notification if assigned."""
    try:
        from app.models.alerts import AlertSeverity, AlertType
        from app.services.alert_service import get_alert_service

        recipient_user_ids: list[int] = []
        if case is not None and case.assigned_to:
            from app.domains.mental_health.models import Counselor

            counselor = (
                await db.execute(
                    select(Counselor).where(Counselor.id == int(case.assigned_to))
                )
            ).scalar_one_or_none()
            if counselor is not None and counselor.user_id is not None:
                recipient_user_ids = [int(counselor.user_id)]

        await get_alert_service(db).create_alert(
            alert_type=AlertType.CASE_CREATED,
            severity=(AlertSeverity.CRITICAL if risk == "critical" else AlertSeverity.HIGH),
            title="Conversation review recommends human follow-up",
            message=(
                f"STA conversation review flagged risk='{risk}' "
                f"(trend={assessment.risk_trend}). Reasoning: "
                f"{(assessment.reasoning or '')[:200]}"
            ),
            alert_metadata={
                "audience": "counselor",
                "recipient_user_ids": recipient_user_ids,
                "user_id": user_id,
                "conversation_id": str(conversation_id or ""),
                "session_id": session_id,
                "risk_level": risk,
            },
        )

        if recipient_user_ids:
            from app.services.sse_broadcaster import get_broadcaster

            push_payload = {
                "title": "Conversation review recommends human follow-up",
                "message": f"Risk '{risk}' detected in a reviewed conversation.",
                "severity": risk,
                "conversation_id": str(conversation_id or ""),
            }
            for recipient_user_id in recipient_user_ids:
                await get_broadcaster().broadcast(
                    "counselor_alert", push_payload, user_id=recipient_user_id
                )
    except Exception as alert_exc:
        logger.warning(
            "[BACKGROUND] Escalation alert failed (non-blocking): %s", alert_exc
        )


async def _escalate_conversation_if_needed(
    *,
    db: AsyncSession,
    user_id: Any,
    conversation_id: Any,
    session_id: Any,
    assessment: Any,
    last_message: str,
) -> None:
    """Open a counselor case + alert when the conversation review demands it."""
    from app.core.redaction import prelog_redact
    from app.domains.mental_health.models.cases import (
        Case,
        CaseSeverityEnum,
        CaseStatusEnum,
    )

    if not user_id:
        return

    user_hash = hashlib.sha256(f"user_{user_id}".encode()).hexdigest()[:16]
    risk = (assessment.overall_risk_level or "").lower()
    severity_map = {
        "critical": CaseSeverityEnum.critical,
        "high": CaseSeverityEnum.high,
        "moderate": CaseSeverityEnum.med,
    }
    severity = severity_map.get(risk, CaseSeverityEnum.high)
    routed_pool = "peer" if severity in (CaseSeverityEnum.low, CaseSeverityEnum.med) else "counselor"

    case: Case | None = None
    try:
        existing = await db.execute(
            select(Case)
            .where(Case.user_hash == user_hash)
            .where(Case.status != CaseStatusEnum.closed)
            .where(Case.session_id == session_id)
        )
        existing_case = existing.scalar_one_or_none()
        if existing_case is not None:
            case = existing_case
            logger.info(
                "[BACKGROUND] Escalation deduped: open case already exists for user %s.",
                user_id,
            )
        else:
            summary_source = getattr(assessment, "conversation_summary", None) or last_message or ""
            sla_minutes = 15 if severity == CaseSeverityEnum.critical else 60
            case = Case(
                status=CaseStatusEnum.new,
                severity=severity,
                routed_pool=routed_pool,
                assigned_to=None,
                user_hash=user_hash,
                session_id=session_id,
                summary_redacted=prelog_redact(summary_source),
                sla_breach_at=datetime.utcnow() + timedelta(minutes=sla_minutes),
            )
            db.add(case)
            await db.flush()

            await _auto_assign_review_case(db, case, severity, routed_pool)
            await _publish_review_case_events(
                case=case,
                severity=severity,
                user_hash=user_hash,
                session_id=session_id,
                conversation_id=conversation_id,
            )

            logger.warning(
                "[BACKGROUND] Case created from conversation review: case_id=%s, "
                "severity=%s, assigned_to=%s, conversation=%s",
                case.id,
                severity.value,
                case.assigned_to,
                conversation_id,
            )

        await _send_escalation_alert(
            db=db,
            case=case,
            user_id=user_id,
            conversation_id=conversation_id,
            session_id=session_id,
            assessment=assessment,
            risk=risk,
        )

    except Exception as exc:
        logger.error(
            "[BACKGROUND] Conversation escalation failed (assessment already stored): %s",
            exc,
            exc_info=True,
        )
