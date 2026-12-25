"""Database query and quiet-hours check helpers for proactive triggers."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.models import Conversation
from app.domains.mental_health.models.quests import QuestInstance
from app.models import User
from app.models.proactive_message import (
    ProactiveMessage,
    ProactiveMessageSource,
    ProactiveMessageStatus,
)

from .constants import GLOBAL_CAP_HOURS


async def _has_recent_proactive(
    db: AsyncSession, user_id: int, *, hours: int = GLOBAL_CAP_HOURS
) -> bool:
    """Source-agnostic 48h cap: any pending/read proactive message recently?"""
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    result = await db.execute(
        select(ProactiveMessage.id)
        .where(
            ProactiveMessage.user_id == user_id,
            ProactiveMessage.created_at >= cutoff,
            ProactiveMessage.status.in_(
                [ProactiveMessageStatus.pending, ProactiveMessageStatus.read]
            ),
        )
        .limit(1)
    )
    return result.scalar_one_or_none() is not None


async def _has_recent_source(
    db: AsyncSession, user_id: int, source: ProactiveMessageSource, *, days: int
) -> bool:
    """Per-trigger cooldown: this source already delivered within ``days``?"""
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(ProactiveMessage.id)
        .where(
            ProactiveMessage.user_id == user_id,
            ProactiveMessage.source == source,
            ProactiveMessage.created_at >= cutoff,
        )
        .limit(1)
    )
    return result.scalar_one_or_none() is not None


async def _user_in_quiet_hours(user: User, now: datetime) -> bool:
    """True when the user's local wall clock is inside their quiet hours."""
    prefs = user.preferences
    if not prefs or prefs.notification_quiet_hours_start is None:
        return False
    from app.services.plan_followup_service import _in_quiet_hours, _user_timezone

    now_local = now.astimezone(_user_timezone(prefs.preferred_timezone))
    return _in_quiet_hours(
        now_local,
        prefs.notification_quiet_hours_start,
        prefs.notification_quiet_hours_end,
    )


async def _last_activity(user: User) -> Optional[datetime]:
    """Latest profile/user activity date (chat timestamp merged in by the scan)."""
    candidates: list[datetime] = []
    profile_date = getattr(user.profile, "last_activity_date", None)
    if profile_date:
        candidates.append(datetime.combine(profile_date, datetime.min.time(), tzinfo=timezone.utc))
    if user.last_activity_date:
        candidates.append(
            datetime.combine(user.last_activity_date, datetime.min.time(), tzinfo=timezone.utc)
        )
    return max(candidates) if candidates else None


async def _last_chat_timestamp(db: AsyncSession, user_id: int) -> Optional[datetime]:
    result = await db.execute(
        select(Conversation.timestamp)
        .where(Conversation.user_id == user_id)
        .order_by(Conversation.timestamp.desc())
        .limit(1)
    )
    ts = result.scalar_one_or_none()
    if ts is not None and ts.tzinfo is None:
        ts = ts.replace(tzinfo=timezone.utc)
    return ts


async def _quest_engaged_recently(
    db: AsyncSession, user_id: int, *, days: int
) -> bool:
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(QuestInstance.id)
        .where(QuestInstance.user_id == user_id, QuestInstance.issued_at >= cutoff)
        .limit(1)
    )
    return result.scalar_one_or_none() is not None
