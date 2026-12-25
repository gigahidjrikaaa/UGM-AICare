"""Delivery guardrails and proactive message dispatch for plan follow-ups."""
from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.models import Conversation, InterventionPlanRecord
from app.domains.mental_health.models.autopilot_actions import (
    AutopilotAction,
    AutopilotActionStatus,
)
from app.models import ProactiveMessage, ProactiveMessageSource, ProactiveMessageStatus
from app.models.user import User

logger = logging.getLogger(__name__)


async def deliver_plan_followup(db: AsyncSession, action: AutopilotAction) -> dict[str, Any]:
    """Deliver the plan follow-up as a ProactiveMessage + SSE event.

    Any guardrail skip returns ``{"skipped": <reason>}`` — the worker marks
    the action confirmed, no retries.
    """
    import app.services.plan_followup_service as _pkg

    payload = action.payload_json or {}
    user_id = payload.get("user_id")
    plan_id = payload.get("plan_id")
    session_id = str(payload.get("session_id") or f"proactive-{plan_id}")

    user = (
        await db.execute(select(User).where(User.id == user_id))
    ).scalar_one_or_none()
    if user is None:
        return {"skipped": "user_not_found"}
    if not bool(user.consent_proactive_chat):
        return {"skipped": "consent_not_granted"}

    plan = (
        await db.execute(
            select(InterventionPlanRecord).where(InterventionPlanRecord.id == plan_id)
        )
    ).scalar_one_or_none()
    if plan is None or plan.status != "active" or not plan.is_active:
        return {"skipped": "plan_inactive"}

    total = int(plan.total_steps or 0)
    done = int(plan.completed_steps or 0)
    if total > 0 and done >= total:
        return {"skipped": "plan_completed"}

    now = datetime.now(timezone.utc)
    recent_cutoff = now - _pkg.RECENT_ACTIVITY_WINDOW
    last_conversation = (
        await db.execute(
            select(func.max(Conversation.timestamp)).where(
                Conversation.user_id == user_id
            )
        )
    ).scalar()
    if last_conversation and last_conversation >= recent_cutoff:
        return {"skipped": "user_recently_active"}
    if plan.last_viewed_at and plan.last_viewed_at >= recent_cutoff:
        return {"skipped": "user_recently_active"}

    cap_cutoff = now - _pkg.FREQUENCY_CAP_WINDOW
    recent_proactive = (
        await db.execute(
            select(ProactiveMessage.id)
            .where(
                ProactiveMessage.user_id == user_id,
                ProactiveMessage.created_at >= cap_cutoff,
                ProactiveMessage.status.in_(
                    [ProactiveMessageStatus.pending, ProactiveMessageStatus.read]
                ),
            )
            .limit(1)
        )
    ).scalar_one_or_none()
    if recent_proactive is not None:
        return {"skipped": "frequency_cap_proactive"}
    if user.last_checkin_sent_at and user.last_checkin_sent_at >= cap_cutoff:
        return {"skipped": "frequency_cap_checkin"}

    message = ProactiveMessage(
        id=str(uuid4()),
        user_id=user_id,
        source=ProactiveMessageSource.plan_followup,
        source_entity_id=plan.id,
        session_id=session_id,
        content_redacted=_pkg._build_followup_text(plan),
        status=ProactiveMessageStatus.pending,
        due_at=action.next_retry_at,
        delivered_at=now,
    )
    db.add(message)

    try:
        from app.services.sse_broadcaster import get_broadcaster

        await get_broadcaster().broadcast(
            "proactive_message",
            {
                "id": message.id,
                "session_id": session_id,
                "content": message.content_redacted,
                "source": ProactiveMessageSource.plan_followup.value,
                "source_entity_id": plan.id,
            },
            user_id=user_id,
        )
    except Exception as exc:  # SSE must never block delivery
        logger.warning("Proactive SSE broadcast failed (message still queued): %s", exc)

    try:
        from app.core.metrics import proactive_messages_delivered_total

        proactive_messages_delivered_total.labels(
            source=ProactiveMessageSource.plan_followup.value
        ).inc()
    except Exception:
        pass
    logger.info(
        "Plan follow-up delivered: plan_id=%s, user_id=%s, message_id=%s",
        plan.id,
        user_id,
        message.id,
    )
    return {
        "delivered": True,
        "proactive_message_id": message.id,
        "session_id": session_id,
        "plan_id": plan.id,
        "status": AutopilotActionStatus.confirmed.value,
    }
