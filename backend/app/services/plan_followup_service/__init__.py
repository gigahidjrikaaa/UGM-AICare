"""Closed-loop intervention plans: scheduled follow-up chats."""
from __future__ import annotations

from app.domains.mental_health.models.autopilot_actions import AutopilotActionType
from app.domains.mental_health.services.autopilot_action_service import (
    build_idempotency_key,
    enqueue_action,
)

from .constants import (
    DEFAULT_TIMEFRAME,
    FREQUENCY_CAP_WINDOW,
    MAX_TIMEFRAME,
    RECENT_ACTIVITY_WINDOW,
)
from .delivery import deliver_plan_followup
from .scheduler import schedule_plan_followup
from .scheduling_utils import (
    _build_followup_text,
    _in_quiet_hours,
    _next_unfinished_step,
    _user_timezone,
    adjust_for_quiet_hours,
    parse_timeframe_id,
)

__all__ = [
    "AutopilotActionType",
    "DEFAULT_TIMEFRAME",
    "FREQUENCY_CAP_WINDOW",
    "MAX_TIMEFRAME",
    "RECENT_ACTIVITY_WINDOW",
    "_build_followup_text",
    "_in_quiet_hours",
    "_next_unfinished_step",
    "_user_timezone",
    "adjust_for_quiet_hours",
    "build_idempotency_key",
    "deliver_plan_followup",
    "enqueue_action",
    "parse_timeframe_id",
    "schedule_plan_followup",
]
