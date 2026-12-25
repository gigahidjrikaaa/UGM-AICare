"""Clinical, outreach, and RAG autopilot action handlers."""

from __future__ import annotations

import hashlib
import logging
import os
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import select

from app.domains.mental_health.models.assessments import UserScreeningProfile
from app.domains.mental_health.models.autopilot_actions import AutopilotAction
from app.domains.mental_health.models.cases import Case, CaseSeverityEnum, CaseStatusEnum
from app.domains.mental_health.services.proactive_checkins import queue_checkin_execution
from app.models import User
from app.services.compliance_service import record_audit_event

from .config import _risk_to_case_severity

logger = logging.getLogger(__name__)


async def _handle_create_case(action: AutopilotAction) -> dict[str, Any]:
    import app.domains.mental_health.services.autopilot_worker as _pkg

    payload = action.payload_json or {}
    user_hash = str(payload.get("user_hash") or "").strip()
    user_id = payload.get("user_id")
    if not user_hash and user_id is not None:
        user_hash = hashlib.sha256(f"u:{user_id}".encode("utf-8")).hexdigest()
    if not user_hash:
        raise ValueError("create_case requires user_hash or user_id")

    severity = _risk_to_case_severity(str(payload.get("risk_level") or action.risk_level))
    session_id = payload.get("session_id")
    summary = str(payload.get("reasoning") or payload.get("intent") or "Autopilot escalation")

    sla_minutes = 15 if severity == CaseSeverityEnum.critical else 60
    case = Case(
        status=CaseStatusEnum.new,
        severity=severity,
        user_hash=user_hash,
        session_id=str(session_id) if session_id else None,
        conversation_id=None,
        summary_redacted=summary[:1500],
        sla_breach_at=datetime.utcnow() + timedelta(minutes=sla_minutes),
    )

    async with _pkg.AsyncSessionLocal() as db:
        db.add(case)
        await db.flush()
        await record_audit_event(
            db,
            actor_id=(int(user_id) if isinstance(user_id, int) else None),
            actor_role="system",
            action="autopilot.case_created",
            entity_type="case",
            entity_id=str(case.id),
            extra_data={"autopilot_action_id": action.id, "risk_level": action.risk_level},
        )
        await db.commit()

    return {"entity_type": "case", "entity_id": str(case.id)}


async def _handle_create_checkin(action: AutopilotAction) -> dict[str, Any]:
    import app.domains.mental_health.services.autopilot_worker as _pkg

    payload = action.payload_json or {}
    user_id_raw = payload.get("user_id")
    if not isinstance(user_id_raw, int):
        raise ValueError("create_checkin requires integer user_id")

    async with _pkg.AsyncSessionLocal() as db:
        user = (await db.execute(select(User).where(User.id == user_id_raw))).scalar_one_or_none()
        if user is None:
            raise ValueError(f"User not found: {user_id_raw}")

        screening_profile = (
            await db.execute(
                select(UserScreeningProfile).where(UserScreeningProfile.user_id == user.id)
            )
        ).scalar_one_or_none()

        execution = await queue_checkin_execution(
            db=db,
            user=user,
            screening_profile=screening_profile,
            now=datetime.utcnow(),
            app_url=os.getenv("FRONTEND_URL", "http://localhost:22000"),
            risk_level=str(payload.get("risk_level") or action.risk_level or "none"),
            primary_concerns=[],
        )

        await record_audit_event(
            db,
            actor_id=user.id,
            actor_role="system",
            action="autopilot.checkin_queued",
            entity_type="campaign_execution",
            entity_id=str(execution.id),
            extra_data={"autopilot_action_id": action.id, "risk_level": action.risk_level},
        )
        await db.commit()

    return {"entity_type": "campaign_execution", "entity_id": str(execution.id)}


async def _handle_sta_conversation_analysis(action: AutopilotAction) -> dict[str, Any]:
    """Execute a queued STA conversation-end analysis in its own DB session."""
    import app.domains.mental_health.services.autopilot_worker as _pkg
    from app.agents.aika.background_tasks import (
        trigger_sta_conversation_analysis_background,
    )

    payload = action.payload_json or {}
    state: dict[str, Any] = {
        "conversation_id": payload.get("conversation_id"),
        "user_id": payload.get("user_id"),
        "session_id": payload.get("session_id"),
        "message": payload.get("message") or "",
        "conversation_history": payload.get("conversation_history") or [],
        "personal_context": payload.get("personal_context") or {},
        "preferred_model": payload.get("preferred_model"),
        "force_sta_reanalysis": bool(payload.get("force_sta_reanalysis", False)),
        "sta_analysis_completed": False,
    }
    started_at_ts = payload.get("started_at_ts")
    if isinstance(started_at_ts, (int, float)):
        state["started_at"] = datetime.fromtimestamp(float(started_at_ts), tz=timezone.utc)

    async with _pkg.AsyncSessionLocal() as db:
        await trigger_sta_conversation_analysis_background(state, db)

        if state.get("user_id") and state.get("session_id"):
            try:
                from app.domains.mental_health.services.summarization_service import (
                    summarize_and_save,
                )

                await summarize_and_save(int(state["user_id"]), str(state["session_id"]))
            except Exception as summary_exc:
                logger.warning("Conversation summary failed (non-blocking): %s", summary_exc)

        await db.commit()

    assessment = state.get("conversation_assessment") or {}
    return {
        "entity_type": "conversation_risk_assessment",
        "entity_id": str(payload.get("conversation_id") or ""),
        "risk_level": assessment.get("overall_risk_level"),
        "cma_recommended": assessment.get("should_invoke_cma"),
    }


async def _handle_content_embedding(action: AutopilotAction) -> dict[str, Any]:
    """Run the RAG embedding pipeline for one content resource (durable)."""
    from app.services.embedding_service import process_embedding

    resource_id = int((action.payload_json or {}).get("resource_id", 0))
    if not resource_id:
        return {"skipped": "no resource_id"}

    await process_embedding(resource_id)
    return {"embedded": True, "resource_id": resource_id}


async def _handle_plan_followup(action: AutopilotAction) -> dict[str, Any]:
    """Deliver the closed-loop plan follow-up as an in-app proactive message."""
    import app.domains.mental_health.services.autopilot_worker as _pkg
    from app.services.plan_followup_service import deliver_plan_followup

    async with _pkg.AsyncSessionLocal() as db:
        return await deliver_plan_followup(db, action)


async def _handle_screening_followup(action: AutopilotAction) -> dict[str, Any]:
    """Deliver the post-screening follow-up ("how have you been?") in-app."""
    import app.domains.mental_health.services.autopilot_worker as _pkg
    from app.services.proactive_triggers_service import deliver_screening_followup

    async with _pkg.AsyncSessionLocal() as db:
        return await deliver_screening_followup(db, action)
