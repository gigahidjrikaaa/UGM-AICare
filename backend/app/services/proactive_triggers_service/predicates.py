"""Pure eligibility predicates for proactive triggers."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from .constants import NUDGE_INACTIVITY_DAYS_MAX, NUDGE_INACTIVITY_DAYS_MIN


def should_send_no_activity_nudge(
    *,
    last_activity: Optional[datetime],
    now: datetime,
    recent_nudge: bool,
    recent_proactive: bool,
    min_days: int = NUDGE_INACTIVITY_DAYS_MIN,
    max_days: int = NUDGE_INACTIVITY_DAYS_MAX,
) -> bool:
    """True when the student has been quiet between ``min_days`` and
    ``max_days`` and neither cooldown nor the global cap applies."""
    if last_activity is None or recent_nudge or recent_proactive:
        return False
    days_quiet = (now - last_activity).days
    return min_days <= days_quiet <= max_days


def should_send_quests_ready(
    *, quest_engaged: bool, recent_ping: bool, recent_proactive: bool
) -> bool:
    return quest_engaged and not recent_ping and not recent_proactive
