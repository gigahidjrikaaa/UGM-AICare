"""Badge rule definitions, metrics models, and qualification predicates."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, List, Literal, Set

# HACKATHON: Hardcoded dual-chain minting configuration.
# TODO: Replace with environment variable config (e.g., AUTOPILOT_MINT_CHAINS=97,656476,204)
# These chains will receive simultaneous badge mints when a user earns a badge.
# Currently: BSC Testnet only for BNB Chain hackathon
DUAL_MINT_CHAIN_IDS: list[int] = [97]  # BSC Testnet

LET_THERE_BE_BADGE_BADGE_ID = 1
TRIPLE_THREAT_OF_THOUGHTS_BADGE_ID = 2
SEVEN_DAYS_A_WEEK_BADGE_ID = 3
TWO_WEEKS_NOTICE_YOU_GAVE_TO_NEGATIVITY_BADGE_ID = 4
FULL_MOON_POSITIVITY_BADGE_ID = 5
QUARTER_CENTURY_OF_JOURNALING_BADGE_ID = 6
UNLEASH_THE_WORDS_BADGE_ID = 7
BESTIES_BADGE_ID = 8

AchievementAction = Literal[
    "manual_sync",
    "journal_saved",
    "quest_completed",
    "wellness_state_updated",
]


@dataclass(frozen=True)
class BadgeRule:
    badge_id: int
    reason: str
    trigger_actions: Set[AchievementAction]
    min_activity_days: int | None = None
    min_streak: int | None = None
    min_journal_count: int | None = None
    # Badge 7: longest single journal entry must reach this word count
    min_word_count: int | None = None
    # Badge 8: highest number of exchanges in any single conversation session
    min_chat_session_messages: int | None = None


DEFAULT_BADGE_RULES: tuple[BadgeRule, ...] = (
    BadgeRule(
        badge_id=LET_THERE_BE_BADGE_BADGE_ID,
        reason="First activity",
        trigger_actions={"manual_sync", "journal_saved", "quest_completed"},
        min_activity_days=1,
    ),
    BadgeRule(
        badge_id=TRIPLE_THREAT_OF_THOUGHTS_BADGE_ID,
        reason="3 days of activity",
        trigger_actions={"manual_sync", "journal_saved", "quest_completed"},
        min_activity_days=3,
    ),
    BadgeRule(
        badge_id=SEVEN_DAYS_A_WEEK_BADGE_ID,
        reason="7-day streak",
        trigger_actions={"manual_sync", "quest_completed", "wellness_state_updated"},
        min_streak=7,
    ),
    BadgeRule(
        badge_id=TWO_WEEKS_NOTICE_YOU_GAVE_TO_NEGATIVITY_BADGE_ID,
        reason="14-day streak",
        trigger_actions={"manual_sync", "quest_completed", "wellness_state_updated"},
        min_streak=14,
    ),
    BadgeRule(
        badge_id=FULL_MOON_POSITIVITY_BADGE_ID,
        reason="30-day streak",
        trigger_actions={"manual_sync", "quest_completed", "wellness_state_updated"},
        min_streak=30,
    ),
    BadgeRule(
        badge_id=QUARTER_CENTURY_OF_JOURNALING_BADGE_ID,
        reason="25 journal entries",
        trigger_actions={"manual_sync", "journal_saved"},
        min_journal_count=25,
    ),
    BadgeRule(
        badge_id=UNLEASH_THE_WORDS_BADGE_ID,
        reason="Journal entry longer than 500 words",
        trigger_actions={"manual_sync", "journal_saved"},
        min_word_count=500,
    ),
    BadgeRule(
        badge_id=BESTIES_BADGE_ID,
        reason="100 messages in a single chat session",
        # No real-time chat trigger exists yet; manual_sync provides the catch-up path.
        trigger_actions={"manual_sync"},
        min_chat_session_messages=100,
    ),
)


@dataclass(frozen=True)
class AchievementMetrics:
    current_streak: int
    journal_count: int
    total_activity_days: int
    # Highest word count across any single journal entry (for badge 7)
    max_entry_word_count: int
    # Highest exchange count in any single conversation session (for badge 8)
    max_chat_session_messages: int


def _qualifies(rule: BadgeRule, metrics: AchievementMetrics) -> bool:
    if rule.min_activity_days is not None and metrics.total_activity_days < rule.min_activity_days:
        return False
    if rule.min_streak is not None and metrics.current_streak < rule.min_streak:
        return False
    if rule.min_journal_count is not None and metrics.journal_count < rule.min_journal_count:
        return False
    if rule.min_word_count is not None and metrics.max_entry_word_count < rule.min_word_count:
        return False
    if (
        rule.min_chat_session_messages is not None
        and metrics.max_chat_session_messages < rule.min_chat_session_messages
    ):
        return False
    return True


def _rules_for_action(action: AchievementAction) -> List[BadgeRule]:
    return [rule for rule in DEFAULT_BADGE_RULES if action in rule.trigger_actions]


def _criteria_qualifies(criteria: Dict[str, Any], metrics: AchievementMetrics) -> bool:
    if not criteria:
        return False

    min_activity_days_raw = criteria.get("min_activity_days")
    min_streak_raw = criteria.get("min_streak")
    min_journal_count_raw = criteria.get("min_journal_count")

    min_activity_days = int(min_activity_days_raw) if min_activity_days_raw is not None else None
    min_streak = int(min_streak_raw) if min_streak_raw is not None else None
    min_journal_count = int(min_journal_count_raw) if min_journal_count_raw is not None else None

    if min_activity_days is not None and metrics.total_activity_days < min_activity_days:
        return False
    if min_streak is not None and metrics.current_streak < min_streak:
        return False
    if min_journal_count is not None and metrics.journal_count < min_journal_count:
        return False

    # Admin templates can also specify word-count or chat-session thresholds
    min_word_count_raw = criteria.get("min_word_count")
    min_chat_session_messages_raw = criteria.get("min_chat_session_messages")
    min_word_count = int(min_word_count_raw) if min_word_count_raw is not None else None
    min_chat_session_messages = (
        int(min_chat_session_messages_raw) if min_chat_session_messages_raw is not None else None
    )

    if min_word_count is not None and metrics.max_entry_word_count < min_word_count:
        return False
    if (
        min_chat_session_messages is not None
        and metrics.max_chat_session_messages < min_chat_session_messages
    ):
        return False

    return True
