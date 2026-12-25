"""Async database query helpers for loading user achievement metrics."""
from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.models import Conversation, JournalEntry, PlayerWellnessState
from app.models import User

from .rules import AchievementMetrics


async def _load_achievement_metrics(db: AsyncSession, user: User) -> AchievementMetrics:
    current_streak = int(getattr(user, "current_streak", 0) or 0)

    journal_count = (
        await db.execute(
            select(func.count(JournalEntry.id)).filter(JournalEntry.user_id == user.id)
        )
    ).scalar() or 0

    total_activity_days = (
        await db.execute(
            select(func.count(func.distinct(JournalEntry.entry_date))).filter(
                JournalEntry.user_id == user.id
            )
        )
    ).scalar() or 0

    wellness_streak = (
        await db.execute(
            select(PlayerWellnessState.current_streak).where(PlayerWellnessState.user_id == user.id)
        )
    ).scalar() or 0
    current_streak = max(current_streak, int(wellness_streak or 0))

    # Max word count across any single journal entry (badge 7 criterion)
    max_entry_word_count = (
        await db.execute(
            select(func.coalesce(func.max(JournalEntry.word_count), 0)).filter(
                JournalEntry.user_id == user.id
            )
        )
    ).scalar() or 0

    # Max exchanges in any single conversation session (badge 8 criterion).
    # Each Conversation row represents one user-assistant exchange, grouped by session_id.
    session_counts_sq = (
        select(func.count(Conversation.id).label("msg_count"))
        .filter(Conversation.user_id == user.id)
        .group_by(Conversation.session_id)
        .subquery()
    )
    max_chat_session_messages = (
        await db.execute(
            select(func.coalesce(func.max(session_counts_sq.c.msg_count), 0))
        )
    ).scalar() or 0

    return AchievementMetrics(
        current_streak=current_streak,
        journal_count=int(journal_count),
        total_activity_days=int(total_activity_days),
        max_entry_word_count=int(max_entry_word_count),
        max_chat_session_messages=int(max_chat_session_messages),
    )
