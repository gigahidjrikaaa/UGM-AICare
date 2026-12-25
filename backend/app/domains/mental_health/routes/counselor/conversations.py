"""Counselor-scoped conversation session statistics, listing, and detail endpoints."""

from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.domains.mental_health.models import Conversation
from app.models import FlaggedSession
from app.models.user import User
from app.routes.admin.utils import decrypt_user_email, hash_user_id
from app.schemas.admin import (
    ConversationStats,
    SessionDetailResponse,
    SessionListItem,
    SessionListResponse,
    SessionUser,
)

from .helpers import (
    _build_session_details_and_analysis,
    _get_counselor_conversation_scope,
    _resolve_user_ids_for_hash,
    require_counselor,
)

router = APIRouter()


@router.get("/conversation-sessions/stats", response_model=ConversationStats)
async def get_counselor_conversation_stats(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
) -> ConversationStats:
    """Return counselor-scoped conversation statistics for assigned caseload."""
    import app.domains.mental_health.routes.counselor as _counselor_pkg

    profile = await _counselor_pkg.get_counselor_profile(current_user, db)
    session_scope, _ = await _get_counselor_conversation_scope(profile, db)

    if not session_scope:
        return ConversationStats(
            total_conversations=0,
            total_sessions=0,
            total_users_with_conversations=0,
            avg_messages_per_session=0.0,
            avg_message_length=0.0,
            avg_response_length=0.0,
            conversations_today=0,
            conversations_this_week=0,
            most_active_hour=0,
        )

    scope_filter = Conversation.session_id.in_(session_scope)

    total_conversations = (
        await db.execute(select(func.count(Conversation.id)).where(scope_filter))
    ).scalar() or 0
    total_sessions = (
        await db.execute(
            select(func.count(func.distinct(Conversation.session_id))).where(scope_filter)
        )
    ).scalar() or 0
    total_users_with_conversations = (
        await db.execute(
            select(func.count(func.distinct(Conversation.user_id))).where(scope_filter)
        )
    ).scalar() or 0

    avg_stats = (
        await db.execute(
            select(
                func.avg(func.length(Conversation.message)).label("avg_message_length"),
                func.avg(func.length(Conversation.response)).label("avg_response_length"),
            ).where(scope_filter)
        )
    ).first()

    session_counts_subq = (
        select(Conversation.session_id, func.count(Conversation.id).label("count"))
        .where(scope_filter)
        .group_by(Conversation.session_id)
        .subquery()
    )
    avg_messages_per_session = (
        await db.execute(select(func.avg(session_counts_subq.c.count)))
    ).scalar()

    today = datetime.now().date()
    week_ago = today - timedelta(days=7)

    conversations_today = (
        await db.execute(
            select(func.count(Conversation.id)).where(
                scope_filter,
                func.date(Conversation.timestamp) == today,
            )
        )
    ).scalar() or 0
    conversations_this_week = (
        await db.execute(
            select(func.count(Conversation.id)).where(
                scope_filter,
                func.date(Conversation.timestamp) >= week_ago,
            )
        )
    ).scalar() or 0

    hour_stats = (
        await db.execute(
            select(
                func.extract("hour", Conversation.timestamp).label("hour"),
                func.count(Conversation.id).label("count"),
            )
            .where(scope_filter)
            .group_by("hour")
        )
    ).all()
    most_active_hour = int(max(hour_stats, key=lambda row: row[1])[0]) if hour_stats else 0

    return ConversationStats(
        total_conversations=int(total_conversations),
        total_sessions=int(total_sessions),
        total_users_with_conversations=int(total_users_with_conversations),
        avg_messages_per_session=float(avg_messages_per_session or 0.0),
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
        conversations_today=int(conversations_today),
        conversations_this_week=int(conversations_this_week),
        most_active_hour=most_active_hour,
    )


@router.get("/conversation-sessions", response_model=SessionListResponse)
async def list_counselor_conversation_sessions(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    session_search: Optional[str] = Query(None),
    user_id_hash: Optional[str] = Query(None, description="Filter by privacy-preserving user hash"),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
) -> SessionListResponse:
    """List conversation sessions that belong to the counselor caseload."""
    import app.domains.mental_health.routes.counselor as _counselor_pkg

    profile = await _counselor_pkg.get_counselor_profile(current_user, db)
    session_scope, user_scope = await _get_counselor_conversation_scope(profile, db)

    if not session_scope:
        return SessionListResponse(sessions=[], total_count=0)

    base = select(
        Conversation.session_id,
        func.count(Conversation.id).label("message_count"),
        func.min(Conversation.timestamp).label("first_time"),
        func.max(Conversation.timestamp).label("last_time"),
        func.max(Conversation.id).label("last_id"),
        func.max(Conversation.user_id).label("user_id"),
    ).where(Conversation.session_id.in_(session_scope))

    if session_search:
        base = base.where(Conversation.session_id.ilike(f"%{session_search}%"))

    matched_user_ids = _resolve_user_ids_for_hash(user_id_hash, user_scope)
    if matched_user_ids is not None:
        if not matched_user_ids:
            return SessionListResponse(sessions=[], total_count=0)
        base = base.where(Conversation.user_id.in_(matched_user_ids))

    if date_from:
        base = base.where(func.date(Conversation.timestamp) >= date_from)
    if date_to:
        base = base.where(func.date(Conversation.timestamp) <= date_to)

    grouped = base.group_by(Conversation.session_id)
    total_count = (
        await db.execute(select(func.count()).select_from(grouped.subquery()))
    ).scalar() or 0

    offset = (page - 1) * limit
    session_rows = (
        await db.execute(grouped.order_by(desc("last_time")).offset(offset).limit(limit))
    ).all()

    if not session_rows:
        return SessionListResponse(sessions=[], total_count=int(total_count))

    session_ids = [str(row.session_id) for row in session_rows]
    flags_q = (
        select(FlaggedSession.session_id, func.count(FlaggedSession.id))
        .where(
            FlaggedSession.session_id.in_(session_ids),
            FlaggedSession.status == "open",
        )
        .group_by(FlaggedSession.session_id)
    )
    open_flags_map = {
        str(session_id): int(count)
        for session_id, count in (await db.execute(flags_q)).all()
    }

    last_ids = [row.last_id for row in session_rows if row.last_id]
    last_messages_map: Dict[int, Conversation] = {}
    if last_ids:
        last_messages = (
            await db.execute(select(Conversation).where(Conversation.id.in_(last_ids)))
        ).scalars().all()
        last_messages_map = {message.id: message for message in last_messages}

    sessions: list[SessionListItem] = []
    for row in session_rows:
        session_id_text = str(row.session_id)
        last_conversation = last_messages_map.get(row.last_id)

        last_preview = ""
        last_role = None
        last_text = None
        if last_conversation:
            last_preview = (last_conversation.message or last_conversation.response or "")[:200]
            last_role = "assistant" if last_conversation.response else "user"
            last_text = last_conversation.response or last_conversation.message or ""

        sessions.append(
            SessionListItem(
                session_id=session_id_text,
                user_id_hash=hash_user_id(int(row.user_id)) if row.user_id is not None else "unknown",
                message_count=int(row.message_count or 0),
                first_time=row.first_time,
                last_time=row.last_time,
                last_preview=last_preview,
                last_role=last_role,
                last_text=last_text,
                open_flag_count=open_flags_map.get(session_id_text, 0),
            )
        )

    return SessionListResponse(sessions=sessions, total_count=int(total_count))


@router.get("/conversation-session/{session_id}", response_model=SessionDetailResponse)
async def get_counselor_conversation_session_detail(
    session_id: str,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
) -> SessionDetailResponse:
    """Return a detailed transcript for a counselor-scoped conversation session."""
    import app.domains.mental_health.routes.counselor as _counselor_pkg

    profile = await _counselor_pkg.get_counselor_profile(current_user, db)
    session_scope, _ = await _get_counselor_conversation_scope(profile, db)

    if session_id not in session_scope:
        raise HTTPException(status_code=404, detail="Session not found")

    conversations = (
        await db.execute(
            select(Conversation)
            .where(Conversation.session_id == session_id)
            .order_by(Conversation.timestamp.asc())
        )
    ).scalars().all()

    if not conversations:
        raise HTTPException(status_code=404, detail="Session not found")

    first_conversation = conversations[0]
    last_conversation = conversations[-1]

    duration_minutes = 0.0
    if len(conversations) > 1 and first_conversation.timestamp and last_conversation.timestamp:
        duration = last_conversation.timestamp - first_conversation.timestamp
        duration_minutes = duration.total_seconds() / 60

    details, analysis = _build_session_details_and_analysis(list(conversations))

    user_row = (
        await db.execute(
            select(
                User.id,
                User.email,
                User.role,
                User.is_active,
                User.created_at,
                User.last_login,
                User.sentiment_score,
            ).where(User.id == first_conversation.user_id)
        )
    ).first()

    session_user: Optional[SessionUser] = None
    if user_row:
        (
            user_id,
            user_email,
            user_role,
            user_is_active,
            user_created_at,
            user_last_login,
            user_sentiment_score,
        ) = user_row
        session_user = SessionUser(
            id=int(user_id),
            email=decrypt_user_email(user_email),
            role=user_role,
            is_active=user_is_active,
            created_at=user_created_at,
            last_login=user_last_login,
            sentiment_score=user_sentiment_score,
        )

    return SessionDetailResponse(
        session_id=session_id,
        user_id_hash=hash_user_id(int(first_conversation.user_id)),
        user=session_user,
        conversation_count=len(conversations),
        first_message_time=first_conversation.timestamp,
        last_message_time=last_conversation.timestamp,
        total_duration_minutes=duration_minutes,
        conversations=details,
        analysis=analysis,
    )
