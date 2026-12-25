"""Helper utilities and timeline builder for user profile routes."""
from __future__ import annotations

import uuid
from datetime import date
from typing import List
from urllib.parse import quote

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.models import (
    Appointment,
    AppointmentType,
    Conversation,
    JournalEntry,
)
from app.models import User, UserBadge
from app.schemas.user import TimelineEntry
from app.services.user_normalization import (
    check_in_code as get_check_in_code,
    ensure_user_normalized_tables,
)


def _normalize_optional_string(value: str | None) -> str | None:
    """Normalize and clean optional string values."""
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


def _calculate_age(dob: date | None) -> int | None:
    if not dob:
        return None
    today = date.today()
    years = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
    return max(years, 0)


async def _ensure_check_in_code(user: User, db: AsyncSession) -> None:
    normalized_user = await ensure_user_normalized_tables(db, user)

    code = get_check_in_code(normalized_user)
    if not code:
        code = uuid.uuid4().hex
        if normalized_user.preferences:
            normalized_user.preferences.check_in_code = code
            db.add(normalized_user.preferences)

    if getattr(normalized_user, "check_in_code", None) != code:
        normalized_user.check_in_code = code
        db.add(normalized_user)

    await db.commit()


def _build_avatar_url(full_name: str | None, check_in_code: str) -> str:
    seed = full_name or check_in_code
    return f"https://api.dicebear.com/7.x/initials/png?seed={quote(seed)}"


async def _build_timeline(user_id: int, db: AsyncSession) -> List[TimelineEntry]:
    timeline: List[TimelineEntry] = []

    journal_stmt = (
        select(
            JournalEntry.id,
            JournalEntry.entry_date,
            JournalEntry.content,
            JournalEntry.created_at,
        )
        .where(JournalEntry.user_id == user_id)
        .order_by(JournalEntry.created_at.desc())
        .limit(10)
    )
    journal_entries = (await db.execute(journal_stmt)).all()
    for entry_id, entry_date, content, created_at in journal_entries:
        description = (content[:160] + "...") if len(content) > 160 else content
        timeline.append(
            TimelineEntry(
                kind="journal",
                title="Journal entry submitted",
                description=description,
                timestamp=created_at,
                metadata={
                    "entry_id": entry_id,
                    "entry_date": date.fromisoformat(str(entry_date)).isoformat(),
                },
            )
        )

    session_starts_subquery = (
        select(
            Conversation.session_id,
            func.min(Conversation.timestamp).label("started_at"),
        )
        .where(Conversation.user_id == user_id)
        .group_by(Conversation.session_id)
        .subquery()
    )

    conversation_stmt = (
        select(Conversation, session_starts_subquery.c.started_at)
        .join(
            session_starts_subquery,
            and_(
                Conversation.session_id == session_starts_subquery.c.session_id,
                Conversation.timestamp == session_starts_subquery.c.started_at,
            ),
        )
        .order_by(session_starts_subquery.c.started_at.desc())
        .limit(10)
    )
    conversation_rows = await db.execute(conversation_stmt)
    for convo, started_at in conversation_rows.all():
        raw_message = (convo.message or "").strip()
        normalized = " ".join(raw_message.split())
        if normalized:
            topic = normalized[:80]
            if len(normalized) > 80:
                topic = topic.rstrip() + "..."
            title = f"Opened a session with Aika about {topic}"
        else:
            title = "Opened a session with Aika"

        timeline.append(
            TimelineEntry(
                kind="conversation",
                title=title,
                description=None,
                timestamp=started_at,
                metadata={"session_id": convo.session_id},
            )
        )

    appointment_stmt = (
        select(Appointment, AppointmentType)
        .join(AppointmentType, Appointment.appointment_type_id == AppointmentType.id)
        .where(Appointment.user_id == user_id)
        .order_by(Appointment.appointment_datetime.desc())
        .limit(10)
    )
    appointment_rows = await db.execute(appointment_stmt)
    for appointment, appointment_type in appointment_rows.all():
        title = (
            f"Appointment: {appointment_type.name}"
            if getattr(appointment_type, "name", None)
            else "Therapy appointment"
        )
        timeline.append(
            TimelineEntry(
                kind="appointment",
                title=title,
                description=f"Status: {appointment.status}",
                timestamp=appointment.appointment_datetime,
                metadata={"appointment_id": appointment.id},
            )
        )

    badge_stmt = (
        select(UserBadge)
        .where(UserBadge.user_id == user_id)
        .order_by(UserBadge.awarded_at.desc())
        .limit(10)
    )
    badges = (await db.execute(badge_stmt)).scalars().all()
    for badge in badges:
        timeline.append(
            TimelineEntry(
                kind="badge",
                title="New badge earned",
                description=f"Badge #{badge.badge_id}",
                timestamp=badge.awarded_at,
                metadata={"transaction_hash": badge.transaction_hash},
            )
        )

    timeline.sort(key=lambda entry: entry.timestamp, reverse=True)
    return timeline[:20]
