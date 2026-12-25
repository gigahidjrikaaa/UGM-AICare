"""Proactive trigger pack: no-activity nudge, screening follow-up, quests-ready."""
from __future__ import annotations

from app.core.settings import settings

from .constants import (
    FOLLOWUP_COOLDOWN_DAYS,
    FOLLOWUP_DELAY_DAYS,
    GLOBAL_CAP_HOURS,
    NO_ACTIVITY_NUDGE_TEXT,
    NUDGE_COOLDOWN_DAYS,
    NUDGE_INACTIVITY_DAYS_MAX,
    NUDGE_INACTIVITY_DAYS_MIN,
    QUESTS_ACTIVE_WINDOW_DAYS,
    QUESTS_READY_COOLDOWN_DAYS,
    QUESTS_READY_TEXT,
    SCREENING_FOLLOWUP_TEXT,
)
from .delivery import (
    _deliver,
    deliver_screening_followup,
    run_proactive_trigger_scan,
    schedule_screening_followup,
)
from .predicates import should_send_no_activity_nudge, should_send_quests_ready
from .queries import (
    _has_recent_proactive,
    _has_recent_source,
    _last_activity,
    _last_chat_timestamp,
    _quest_engaged_recently,
    _user_in_quiet_hours,
)

__all__ = [
    "FOLLOWUP_COOLDOWN_DAYS",
    "FOLLOWUP_DELAY_DAYS",
    "GLOBAL_CAP_HOURS",
    "NO_ACTIVITY_NUDGE_TEXT",
    "NUDGE_COOLDOWN_DAYS",
    "NUDGE_INACTIVITY_DAYS_MAX",
    "NUDGE_INACTIVITY_DAYS_MIN",
    "QUESTS_ACTIVE_WINDOW_DAYS",
    "QUESTS_READY_COOLDOWN_DAYS",
    "QUESTS_READY_TEXT",
    "SCREENING_FOLLOWUP_TEXT",
    "_deliver",
    "_has_recent_proactive",
    "_has_recent_source",
    "_last_activity",
    "_last_chat_timestamp",
    "_quest_engaged_recently",
    "_user_in_quiet_hours",
    "deliver_screening_followup",
    "run_proactive_trigger_scan",
    "schedule_screening_followup",
    "settings",
    "should_send_no_activity_nudge",
    "should_send_quests_ready",
]
