"""Conversation listing, summary, and detail endpoints."""
from __future__ import annotations

import logging
from datetime import date
from typing import Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import case, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.models import Conversation
from app.models import User
from app.routes.admin.utils import hash_user_id
from app.schemas.admin import (
    ConversationDetailResponse,
    ConversationListItem,
    ConversationStats,
    ConversationsResponse,
)

from .helpers import _compute_conversation_stats, _compute_simple_sentiment

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/conversations", response_model=ConversationsResponse)
async def get_conversations(
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=100),
    search: Optional[str] = Query(None, description="Search in message or response content"),
    session_id: Optional[str] = Query(None, description="Filter by session ID"),
    date_from: Optional[date] = Query(None, description="Filter conversations from this date"),
    date_to: Optional[date] = Query(None, description="Filter conversations to this date"),
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> ConversationsResponse:
    """List conversations with pagination and privacy-preserving fields."""
    logger.info(
        "Admin %s requesting conversations list (page=%s, limit=%s)",
        admin_user.id,
        page,
        limit,
    )

    query = select(Conversation).order_by(desc(Conversation.timestamp))

    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                Conversation.message.ilike(pattern),
                Conversation.response.ilike(pattern),
            )
        )

    if session_id:
        query = query.filter(Conversation.session_id == session_id)

    if date_from:
        query = query.filter(func.date(Conversation.timestamp) >= date_from)

    if date_to:
        query = query.filter(func.date(Conversation.timestamp) <= date_to)

    total_count = (
        await db.execute(select(func.count()).select_from(query.subquery()))
    ).scalar() or 0
    offset = (page - 1) * limit
    conversations = (
        await db.execute(query.offset(offset).limit(limit))
    ).scalars().all()

    session_counts: Dict[str, int] = {}
    last_role: Dict[str, str] = {}
    last_text: Dict[str, str] = {}

    if conversations:
        session_ids = list({conv.session_id for conv in conversations})
        session_count_query = (
            select(Conversation.session_id, func.count(Conversation.id))
            .filter(Conversation.session_id.in_(session_ids))
            .group_by(Conversation.session_id)
        )
        session_counts = {
            sid: cnt for sid, cnt in await db.execute(session_count_query)
        }

        last_subq = (
            select(
                Conversation.session_id.label("sid"),
                func.max(Conversation.timestamp).label("max_ts"),
            )
            .filter(Conversation.session_id.in_(session_ids))
            .group_by(Conversation.session_id)
            .subquery()
        )
        role_expr = case((Conversation.response.isnot(None), "assistant"), else_="user")
        last_rows = await db.execute(
            select(
                Conversation.session_id,
                Conversation.message,
                Conversation.response,
                role_expr,
            ).join(
                last_subq,
                (Conversation.session_id == last_subq.c.sid)
                & (Conversation.timestamp == last_subq.c.max_ts),
            )
        )
        for sid, msg, resp, role in last_rows.all():
            last_text[str(sid)] = resp or msg or ""
            last_role[str(sid)] = role

    conversation_items = [
        ConversationListItem(
            id=conv.id,
            user_id_hash=hash_user_id(conv.user_id),
            session_id=conv.session_id,
            conversation_id=conv.conversation_id,
            message_preview=(conv.message or "")[:100],
            response_preview=(conv.response or "")[:100],
            timestamp=conv.timestamp,
            message_length=len(conv.message or ""),
            response_length=len(conv.response or ""),
            session_message_count=int(session_counts.get(conv.session_id, 1)),
            last_role=last_role.get(conv.session_id),
            last_text=last_text.get(conv.session_id),
        )
        for conv in conversations
    ]

    stats = await _compute_conversation_stats(db)
    return ConversationsResponse(
        conversations=conversation_items,
        total_count=total_count,
        stats=stats,
    )


@router.get("/conversations/summary", response_model=ConversationStats)
async def get_conversations_summary(
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> ConversationStats:
    """Return aggregate conversation stats for dashboards."""
    del admin_user
    return await _compute_conversation_stats(db)


@router.get("/conversations/{conversation_id}", response_model=ConversationDetailResponse)
async def get_conversation_detail(
    conversation_id: int,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> ConversationDetailResponse:
    """Detailed information for a single conversation."""
    del admin_user
    conversation = await db.get(Conversation, conversation_id)
    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )

    sentiment_score = _compute_simple_sentiment(
        conversation.message,
        conversation.response,
    )

    return ConversationDetailResponse(
        id=conversation.id,
        user_id_hash=hash_user_id(conversation.user_id),
        session_id=conversation.session_id,
        conversation_id=conversation.conversation_id,
        message=conversation.message or "",
        response=conversation.response or "",
        timestamp=conversation.timestamp,
        sentiment_score=sentiment_score,
    )
