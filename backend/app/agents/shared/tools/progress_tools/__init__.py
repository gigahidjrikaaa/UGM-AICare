"""
Progress and activity tracking tools for agent system.

Provides tools for tracking user engagement across platform features:
journals, appointments, quests, achievements, streaks, and intervention completion.
"""
from __future__ import annotations

from .interventions import (
    get_intervention_plan_progress,
    get_user_intervention_plan_progress,
)
from .journal_and_appointments import (
    MAX_APPOINTMENTS,
    MAX_BADGES,
    MAX_JOURNAL_CONTENT_LENGTH,
    MAX_JOURNAL_ENTRIES,
    MAX_QUESTS,
    get_appointment_history,
    get_journal_entries,
)
from .quests_and_badges import (
    get_achievement_badges,
    get_active_quests,
    get_activity_streak,
    get_completed_quests,
    get_quest_progress,
)

__all__ = [
    "MAX_JOURNAL_ENTRIES",
    "MAX_APPOINTMENTS",
    "MAX_QUESTS",
    "MAX_BADGES",
    "MAX_JOURNAL_CONTENT_LENGTH",
    "get_journal_entries",
    "get_appointment_history",
    "get_active_quests",
    "get_completed_quests",
    "get_quest_progress",
    "get_achievement_badges",
    "get_activity_streak",
    "get_intervention_plan_progress",
    "get_user_intervention_plan_progress",
]
