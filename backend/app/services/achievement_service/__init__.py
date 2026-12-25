"""Achievement evaluation and badge minting package."""
from __future__ import annotations

from app.domains.blockchain.nft.chain_registry import DEFAULT_BADGE_CHAIN_ID

from .metrics import _load_achievement_metrics
from .minting import (
    sync_user_achievements,
    trigger_achievement_check,
)
from .pending_grants import drain_pending_grants
from .rules import (
    BESTIES_BADGE_ID,
    DEFAULT_BADGE_RULES,
    DUAL_MINT_CHAIN_IDS,
    FULL_MOON_POSITIVITY_BADGE_ID,
    LET_THERE_BE_BADGE_BADGE_ID,
    QUARTER_CENTURY_OF_JOURNALING_BADGE_ID,
    SEVEN_DAYS_A_WEEK_BADGE_ID,
    TRIPLE_THREAT_OF_THOUGHTS_BADGE_ID,
    TWO_WEEKS_NOTICE_YOU_GAVE_TO_NEGATIVITY_BADGE_ID,
    UNLEASH_THE_WORDS_BADGE_ID,
    AchievementAction,
    AchievementMetrics,
    BadgeRule,
    _criteria_qualifies,
    _qualifies,
    _rules_for_action,
)

__all__ = [
    "AchievementAction",
    "AchievementMetrics",
    "BESTIES_BADGE_ID",
    "BadgeRule",
    "DEFAULT_BADGE_CHAIN_ID",
    "DEFAULT_BADGE_RULES",
    "DUAL_MINT_CHAIN_IDS",
    "FULL_MOON_POSITIVITY_BADGE_ID",
    "LET_THERE_BE_BADGE_BADGE_ID",
    "QUARTER_CENTURY_OF_JOURNALING_BADGE_ID",
    "SEVEN_DAYS_A_WEEK_BADGE_ID",
    "TRIPLE_THREAT_OF_THOUGHTS_BADGE_ID",
    "TWO_WEEKS_NOTICE_YOU_GAVE_TO_NEGATIVITY_BADGE_ID",
    "UNLEASH_THE_WORDS_BADGE_ID",
    "_criteria_qualifies",
    "_load_achievement_metrics",
    "_qualifies",
    "_rules_for_action",
    "drain_pending_grants",
    "sync_user_achievements",
    "trigger_achievement_check",
]
