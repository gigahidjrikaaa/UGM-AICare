"""Quest, achievement badge, and daily streak tracking tools."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Any, Dict

from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.shared.tools.registry import register_tool
from app.domains.mental_health.models import (
    JournalEntry,
    QuestInstance,
    QuestStatusEnum,
)
from app.models import UserBadge

from .journal_and_appointments import MAX_BADGES, MAX_QUESTS

logger = logging.getLogger(__name__)


@register_tool(
    name="get_active_quests",
    description="Get user's currently active gamification quests. Shows progress, targets, and expiration dates. Use to encourage quest completion.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "integer",
                "description": "The user's ID",
            },
            "limit": {
                "type": "integer",
                "description": f"Maximum quests to return (default {MAX_QUESTS})",
            },
        },
        "required": ["user_id"],
    },
    category="progress_tracking",
    requires_db=True,
    requires_user_id=False,
)
async def get_active_quests(
    db: AsyncSession,
    user_id: int,
    limit: int = MAX_QUESTS,
    **kwargs,
) -> Dict[str, Any]:
    """Get user's active quests."""
    try:
        result = await db.execute(
            select(QuestInstance)
            .where(
                QuestInstance.user_id == user_id,
                QuestInstance.status == "in_progress",
            )
            .order_by(desc(QuestInstance.started_at))
            .limit(limit)
        )
        quests = result.scalars().all()

        return {
            "user_id": user_id,
            "total_active_quests": len(quests),
            "quests": [
                {
                    "id": quest.id,
                    "template_id": quest.template_id,
                    "title": quest.title,
                    "description": quest.description,
                    "progress": quest.progress,
                    "target": quest.target,
                    "progress_percentage": (quest.progress / quest.target * 100) if quest.target > 0 else 0,
                    "started_at": quest.started_at.isoformat() if quest.started_at else None,
                    "expires_at": quest.expires_at.isoformat() if quest.expires_at else None,
                }
                for quest in quests
            ],
        }
    except Exception as e:
        logger.error(f"Error fetching active quests for user {user_id}: {e}")
        return {
            "error": str(e),
            "user_id": user_id,
        }


@register_tool(
    name="get_completed_quests",
    description="Get user's completed quests and achievements. Use to celebrate accomplishments and motivate continued engagement.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "integer",
                "description": "The user's ID",
            },
            "limit": {
                "type": "integer",
                "description": f"Maximum quests to return (default {MAX_QUESTS})",
            },
        },
        "required": ["user_id"],
    },
    category="progress_tracking",
    requires_db=True,
    requires_user_id=False,
)
async def get_completed_quests(
    db: AsyncSession,
    user_id: int,
    limit: int = MAX_QUESTS,
    **kwargs,
) -> Dict[str, Any]:
    """Get user's completed quests."""
    try:
        result = await db.execute(
            select(QuestInstance)
            .where(
                QuestInstance.user_id == user_id,
                QuestInstance.status == QuestStatusEnum.COMPLETED,
            )
            .order_by(desc(QuestInstance.completed_at))
            .limit(limit)
        )
        quests = result.scalars().all()

        return {
            "user_id": user_id,
            "total_completed_quests": len(quests),
            "quests": [
                {
                    "id": quest.id,
                    "template_id": quest.template_id,
                    "title": quest.title,
                    "description": quest.description,
                    "completed_at": quest.completed_at.isoformat() if quest.completed_at else None,
                    "reward_tokens": quest.reward_tokens,
                    "reward_xp": quest.reward_xp,
                }
                for quest in quests
            ],
        }
    except Exception as e:
        logger.error(f"Error fetching completed quests for user {user_id}: {e}")
        return {
            "error": str(e),
            "user_id": user_id,
        }


@register_tool(
    name="get_quest_progress",
    description="Get detailed progress for a specific quest. Shows current progress, target, percentage complete, and time remaining.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "integer",
                "description": "The user's ID",
            },
            "quest_id": {
                "type": "integer",
                "description": "The quest instance ID to check",
            },
        },
        "required": ["user_id", "quest_id"],
    },
    category="progress_tracking",
    requires_db=True,
    requires_user_id=False,
)
async def get_quest_progress(
    db: AsyncSession,
    user_id: int,
    quest_id: int,
    **kwargs,
) -> Dict[str, Any]:
    """Get specific quest progress details."""
    try:
        result = await db.execute(
            select(QuestInstance).where(
                QuestInstance.id == quest_id,
                QuestInstance.user_id == user_id,
            )
        )
        quest = result.scalar_one_or_none()

        if not quest:
            return {
                "error": "Quest not found",
                "user_id": user_id,
                "quest_id": quest_id,
            }

        progress_pct = (quest.progress / quest.target * 100) if quest.target > 0 else 0

        return {
            "user_id": user_id,
            "quest_id": quest.id,
            "title": quest.title,
            "description": quest.description,
            "status": quest.status.value if quest.status else None,
            "progress": quest.progress,
            "target": quest.target,
            "progress_percentage": progress_pct,
            "is_complete": progress_pct >= 100,
            "started_at": quest.started_at.isoformat() if quest.started_at else None,
            "completed_at": quest.completed_at.isoformat() if quest.completed_at else None,
            "expires_at": quest.expires_at.isoformat() if quest.expires_at else None,
        }
    except Exception as e:
        logger.error(f"Error fetching quest progress for user {user_id}, quest {quest_id}: {e}")
        return {
            "error": str(e),
            "user_id": user_id,
            "quest_id": quest_id,
        }


@register_tool(
    name="get_achievement_badges",
    description="Get user's earned achievement badges (NFTs). Use to acknowledge accomplishments and encourage continued progress.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "integer",
                "description": "The user's ID",
            },
            "limit": {
                "type": "integer",
                "description": f"Maximum badges to return (default {MAX_BADGES})",
            },
        },
        "required": ["user_id"],
    },
    category="progress_tracking",
    requires_db=True,
    requires_user_id=False,
)
async def get_achievement_badges(
    db: AsyncSession,
    user_id: int,
    limit: int = MAX_BADGES,
    **kwargs,
) -> Dict[str, Any]:
    """Get user's earned achievement badges (NFTs)."""
    try:
        result = await db.execute(
            select(UserBadge)
            .where(UserBadge.user_id == user_id)
            .order_by(desc(UserBadge.earned_at))
            .limit(limit)
        )
        badges = result.scalars().all()

        return {
            "user_id": user_id,
            "total_badges": len(badges),
            "badges": [
                {
                    "id": badge.id,
                    "badge_id": badge.badge_id,
                    "name": badge.name,
                    "description": badge.description,
                    "earned_at": badge.earned_at.isoformat() if badge.earned_at else None,
                    "nft_token_id": badge.nft_token_id,
                    "nft_minted": badge.nft_token_id is not None,
                }
                for badge in badges
            ],
        }
    except Exception as e:
        logger.error(f"Error fetching badges for user {user_id}: {e}")
        return {
            "error": str(e),
            "user_id": user_id,
        }


@register_tool(
    name="get_activity_streak",
    description="Get user's daily engagement streak. Shows how many consecutive days the user has been active. Use to motivate continued engagement.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "integer",
                "description": "The user's ID",
            }
        },
        "required": ["user_id"],
    },
    category="progress_tracking",
    requires_db=True,
    requires_user_id=False,
)
async def get_activity_streak(
    db: AsyncSession,
    user_id: int,
    **kwargs,
) -> Dict[str, Any]:
    """Get user's daily engagement streak."""
    try:
        cutoff = datetime.utcnow() - timedelta(days=90)
        result = await db.execute(
            select(func.date(JournalEntry.created_at).label("activity_date"))
            .where(
                JournalEntry.user_id == user_id,
                JournalEntry.created_at >= cutoff,
            )
            .group_by(func.date(JournalEntry.created_at))
            .order_by(desc("activity_date"))
        )
        activity_dates = [row[0] for row in result.all()]

        streak = 0
        today = datetime.utcnow().date()

        for i, date_val in enumerate(activity_dates):
            expected_date = today - timedelta(days=i)
            if date_val == expected_date:
                streak += 1
            else:
                break

        return {
            "user_id": user_id,
            "current_streak": streak,
            "last_activity": activity_dates[0].isoformat() if activity_dates else None,
            "total_active_days": len(activity_dates),
            "streak_calculation_method": "journal_entries",
        }
    except Exception as e:
        logger.error(f"Error calculating streak for user {user_id}: {e}")
        return {
            "error": str(e),
            "user_id": user_id,
        }
