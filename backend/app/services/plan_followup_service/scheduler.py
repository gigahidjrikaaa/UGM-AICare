"""Scheduling logic for intervention plan follow-up autopilot actions."""
from __future__ import annotations

import logging
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.models import InterventionPlanRecord
from app.domains.mental_health.models.autopilot_actions import AutopilotAction
from app.models.user_preferences import UserPreferences

logger = logging.getLogger(__name__)


async def schedule_plan_followup(
    db: AsyncSession,
    plan: InterventionPlanRecord,
    *,
    commit: bool = True,
) -> AutopilotAction | None:
    """Enqueue the follow-up autopilot action for a freshly created plan.

    Idempotent: the idempotency key is derived from (user, plan), so
    re-invocation returns the existing action. ``commit=False`` lets the
    caller own the transaction boundary.
    """
    import app.services.plan_followup_service as _pkg

    timeframe = ""
    try:
        timeframe = str((plan.plan_data or {}).get("next_check_in", {}).get("timeframe") or "")
    except AttributeError:
        timeframe = ""
    delta = _pkg.parse_timeframe_id(timeframe)
    due_at = datetime.now(timezone.utc) + delta

    prefs = (
        await db.execute(
            select(UserPreferences).where(UserPreferences.user_id == plan.user_id)
        )
    ).scalar_one_or_none()
    if prefs is not None:
        due_at = _pkg.adjust_for_quiet_hours(
            due_at,
            quiet_start=prefs.notification_quiet_hours_start,
            quiet_end=prefs.notification_quiet_hours_end,
            tz_name=getattr(prefs, "preferred_timezone", None),
        )

    session_id = f"proactive-{plan.id}"
    result = await _pkg.enqueue_action(
        db,
        action_type=_pkg.AutopilotActionType.plan_followup,
        risk_level="low",
        idempotency_key=_pkg.build_idempotency_key(
            f"plan_followup:{plan.user_id}:{plan.id}"
        ),
        payload_json={
            "user_id": plan.user_id,
            "plan_id": plan.id,
            "session_id": session_id,
            "due_at": due_at.isoformat(),
        },
        commit=False,
    )
    result.next_retry_at = due_at
    if commit:
        await db.commit()
    logger.info(
        "Plan follow-up scheduled: plan_id=%s, user_id=%s, due_at=%s (from timeframe %r)",
        plan.id,
        plan.user_id,
        due_at.isoformat(),
        timeframe or "<none>",
    )
    return result
