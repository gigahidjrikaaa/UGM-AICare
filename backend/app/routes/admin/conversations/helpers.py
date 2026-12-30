"""Shared helpers for admin conversation, assessment, and session endpoints."""
from __future__ import annotations

import re
from datetime import datetime, timedelta
from typing import Optional, Sequence

from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.models import Conversation
from app.domains.mental_health.models.assessments import ConversationRiskAssessment
from app.domains.mental_health.models.journal import JournalEntry
from app.domains.mental_health.services.affective_discordance import (
    compute_affective_discordance,
)
from app.routes.admin.utils import hash_user_id
from app.schemas.admin import (
    ConversationRiskAssessmentResponse,
    ConversationStats,
)

_POS_WORDS = {
    "good",
    "great",
    "happy",
    "calm",
    "relief",
    "thanks",
    "helpful",
    "better",
    "improve",
    "manage",
}
_NEG_WORDS = {
    "bad",
    "sad",
    "anxious",
    "anxiety",
    "panic",
    "stress",
    "stressed",
    "overwhelmed",
    "angry",
    "depress",
    "hopeless",
}


def _compute_simple_sentiment(
    message: Optional[str],
    response: Optional[str],
) -> Optional[float]:
    """Compute simple lexicon-based sentiment polarity in [-1.0, 1.0]."""
    try:
        tokens = re.findall(
            r"[a-zà-öø-ÿ\-']+",
            f"{message or ''} {response or ''}".lower(),
        )
        pos = sum(1 for t in tokens if t in _POS_WORDS)
        neg = sum(1 for t in tokens if t in _NEG_WORDS)
        total = pos + neg
        return (pos - neg) / total if total else None
    except Exception:  # pragma: no cover
        return None


async def _resolve_user_ids_for_hash(
    db: AsyncSession,
    user_id_hash: Optional[str],
) -> Optional[list[int]]:
    """Resolve hashed user identifier into concrete user IDs."""
    if not user_id_hash:
        return None

    normalized_hash = user_id_hash.strip()
    if not normalized_hash:
        return None

    user_ids = (
        await db.execute(
            select(func.distinct(Conversation.user_id)).where(
                Conversation.user_id.isnot(None)
            )
        )
    ).scalars().all()

    return [
        int(uid)
        for uid in user_ids
        if uid is not None and hash_user_id(int(uid)) == normalized_hash
    ]


async def _fetch_latest_journal_entry(
    db: AsyncSession,
    user_id: Optional[int],
) -> Optional[JournalEntry]:
    if user_id is None:
        return None
    result = await db.execute(
        select(JournalEntry)
        .where(JournalEntry.user_id == user_id)
        .order_by(desc(JournalEntry.entry_date), desc(JournalEntry.created_at))
        .limit(1)
    )
    return result.scalars().first()


async def _fetch_latest_journal_entries_map(
    db: AsyncSession,
    user_ids: Sequence[int],
) -> dict[int, JournalEntry]:
    """Fetch the latest journal entry per user in a single query."""
    unique_ids = list({int(uid) for uid in user_ids if uid is not None})
    if not unique_ids:
        return {}

    ranked = (
        select(
            JournalEntry.id.label("journal_id"),
            func.row_number()
            .over(
                partition_by=JournalEntry.user_id,
                order_by=(
                    desc(JournalEntry.entry_date),
                    desc(JournalEntry.created_at),
                    desc(JournalEntry.id),
                ),
            )
            .label("rn"),
        )
        .where(JournalEntry.user_id.in_(unique_ids))
        .subquery()
    )
    rows = (
        await db.execute(
            select(JournalEntry)
            .join(ranked, JournalEntry.id == ranked.c.journal_id)
            .where(ranked.c.rn == 1)
        )
    ).scalars().all()
    return {int(entry.user_id): entry for entry in rows if entry.user_id is not None}


def _build_assessment_response(
    record: ConversationRiskAssessment,
    latest_journal: Optional[JournalEntry],
) -> ConversationRiskAssessmentResponse:
    discordance = compute_affective_discordance(
        journal_valence=latest_journal.valence if latest_journal else None,
        journal_arousal=latest_journal.arousal if latest_journal else None,
        assessment_pleasure=record.pleasure,
        assessment_arousal=record.arousal,
    )

    return ConversationRiskAssessmentResponse(
        id=record.id,
        conversation_id=record.conversation_id,
        session_id=record.session_id,
        user_id=record.user_id,
        overall_risk_level=record.overall_risk_level,
        risk_trend=record.risk_trend,
        conversation_summary=record.conversation_summary,
        user_context=record.user_context,
        protective_factors=record.protective_factors,
        concerns=record.concerns,
        recommended_actions=record.recommended_actions,
        should_invoke_cma=record.should_invoke_cma,
        reasoning=record.reasoning,
        pleasure=record.pleasure,
        arousal=record.arousal,
        dominance=record.dominance,
        journal_valence=latest_journal.valence if latest_journal else None,
        journal_arousal=latest_journal.arousal if latest_journal else None,
        journal_inferred_dominance=(
            latest_journal.inferred_dominance if latest_journal else None
        ),
        discordance_score=discordance.score,
        discordance_level=discordance.level,
        discordance_reason=discordance.reason,
        message_count=record.message_count,
        conversation_duration_seconds=record.conversation_duration_seconds,
        analysis_timestamp=record.analysis_timestamp,
        raw_assessment=record.raw_assessment,
        created_at=record.created_at,
        updated_at=record.updated_at,
    )


async def _compute_conversation_stats(db: AsyncSession) -> ConversationStats:
    """Compute aggregate conversation statistics for admin listings and summaries."""
    total_conversations = (
        await db.execute(select(func.count(Conversation.id)))
    ).scalar() or 0
    total_sessions = (
        await db.execute(select(func.count(func.distinct(Conversation.session_id))))
    ).scalar() or 0
    total_users_with_conversations = (
        await db.execute(select(func.count(func.distinct(Conversation.user_id))))
    ).scalar() or 0

    avg_stats = (
        await db.execute(
            select(
                func.avg(func.length(Conversation.message)).label("avg_message_length"),
                func.avg(func.length(Conversation.response)).label("avg_response_length"),
            )
        )
    ).first()

    today = datetime.now().date()
    week_ago = today - timedelta(days=7)

    conversations_today = (
        await db.execute(
            select(func.count(Conversation.id)).filter(
                func.date(Conversation.timestamp) == today
            )
        )
    ).scalar() or 0
    conversations_this_week = (
        await db.execute(
            select(func.count(Conversation.id)).filter(
                func.date(Conversation.timestamp) >= week_ago
            )
        )
    ).scalar() or 0

    hour_stats = (
        await db.execute(
            select(
                func.extract("hour", Conversation.timestamp).label("hour"),
                func.count(Conversation.id).label("count"),
            ).group_by("hour")
        )
    ).all()
    most_active_hour = int(max(hour_stats, key=lambda x: x[1])[0]) if hour_stats else 0

    session_counts_subq = (
        select(Conversation.session_id, func.count(Conversation.id).label("count"))
        .group_by(Conversation.session_id)
        .subquery()
    )
    session_stats = (
        await db.execute(
            select(func.avg(session_counts_subq.c.count).label("avg_messages_per_session"))
        )
    ).first()

    return ConversationStats(
        total_conversations=total_conversations,
        total_sessions=total_sessions,
        total_users_with_conversations=total_users_with_conversations,
        avg_messages_per_session=(
            float(session_stats.avg_messages_per_session)
            if session_stats and session_stats.avg_messages_per_session
            else 0.0
        ),
        avg_message_length=(
            float(avg_stats.avg_message_length)
            if avg_stats and avg_stats.avg_message_length
            else 0.0
        ),
        avg_response_length=(
            float(avg_stats.avg_response_length)
            if avg_stats and avg_stats.avg_response_length
            else 0.0
        ),
        conversations_today=conversations_today,
        conversations_this_week=conversations_this_week,
        most_active_hour=most_active_hour,
    )
