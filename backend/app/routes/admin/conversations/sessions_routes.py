"""Conversation session inspection and export endpoints."""
from __future__ import annotations

import csv
import re
from datetime import date
from io import StringIO
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from sqlalchemy import asc, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.models import Conversation
from app.models import FlaggedSession, User
from app.routes.admin.utils import decrypt_user_email, hash_user_id
from app.schemas.admin import (
    ConversationDetailResponse,
    SessionDetailResponse,
    SessionListItem,
    SessionListResponse,
    SessionUser,
)

from .helpers import _compute_simple_sentiment, _resolve_user_ids_for_hash

router = APIRouter()


@router.get("/conversation-session/{session_id}", response_model=SessionDetailResponse)
async def get_conversation_session_detail(
    session_id: str,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> SessionDetailResponse:
    """Detailed information for a conversation session."""
    del admin_user
    conversations = (
        await db.execute(
            select(Conversation)
            .filter(Conversation.session_id == session_id)
            .order_by(asc(Conversation.timestamp))
        )
    ).scalars().all()
    if not conversations:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    first_conv, last_conv = conversations[0], conversations[-1]
    user_id = first_conv.user_id

    duration_minutes = 0.0
    if len(conversations) > 1 and first_conv.timestamp and last_conv.timestamp:
        duration = last_conv.timestamp - first_conv.timestamp
        duration_minutes = duration.total_seconds() / 60

    details = [
        ConversationDetailResponse(
            id=conv.id,
            user_id_hash=hash_user_id(conv.user_id),
            session_id=conv.session_id,
            conversation_id=conv.conversation_id,
            message=conv.message or "",
            response=conv.response or "",
            timestamp=conv.timestamp,
            sentiment_score=_compute_simple_sentiment(conv.message, conv.response),
        )
        for conv in conversations
    ]

    total_user_chars = sum(len(conv.message or "") for conv in conversations)
    total_ai_chars = sum(len(conv.response or "") for conv in conversations)
    msg_count = len(conversations)
    avg_user_len = total_user_chars / msg_count if msg_count else 0.0
    avg_ai_len = total_ai_chars / msg_count if msg_count else 0.0

    all_text = " ".join(
        (conv.message or "") + " " + (conv.response or "") for conv in conversations
    )
    tokens = re.findall(r"[A-Za-zÀ-ÖØ-öø-ÿ\-']{4,}", all_text.lower())
    freq: Dict[str, int] = {}
    for token in tokens:
        freq[token] = freq.get(token, 0) + 1
    top_keywords = sorted(freq.items(), key=lambda x: x[1], reverse=True)[:10]

    analysis = {
        "message_pairs": msg_count,
        "total_user_chars": total_user_chars,
        "total_ai_chars": total_ai_chars,
        "avg_user_message_length": round(avg_user_len, 2),
        "avg_ai_message_length": round(avg_ai_len, 2),
        "top_keywords": top_keywords,
    }

    session_user: Optional[SessionUser] = None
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
            ).where(User.id == user_id)
        )
    ).first()
    if user_row:
        (
            user_row_id,
            user_row_email,
            user_row_role,
            user_row_is_active,
            user_row_created_at,
            user_row_last_login,
            user_row_sentiment_score,
        ) = user_row
        session_user = SessionUser(
            id=user_row_id,
            email=decrypt_user_email(user_row_email),
            role=user_row_role,
            is_active=user_row_is_active,
            created_at=user_row_created_at,
            last_login=user_row_last_login,
            sentiment_score=user_row_sentiment_score,
        )

    return SessionDetailResponse(
        session_id=session_id,
        user_id_hash=hash_user_id(user_id),
        user=session_user,
        conversation_count=len(conversations),
        first_message_time=first_conv.timestamp,
        last_message_time=last_conv.timestamp,
        total_duration_minutes=duration_minutes,
        conversations=details,
        analysis=analysis,
    )


@router.get("/conversation-sessions", response_model=SessionListResponse)
async def list_conversation_sessions(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    session_search: Optional[str] = Query(None),
    user_id_hash: Optional[str] = Query(None, description="Filter by privacy-preserving user hash"),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> SessionListResponse:
    del admin_user
    base = select(
        Conversation.session_id,
        func.count(Conversation.id).label("message_count"),
        func.min(Conversation.timestamp).label("first_time"),
        func.max(Conversation.timestamp).label("last_time"),
        func.max(Conversation.id).label("last_id"),
        func.max(Conversation.user_id).label("user_id"),
    )

    if session_search:
        base = base.filter(Conversation.session_id.ilike(f"%{session_search}%"))

    matched_user_ids = await _resolve_user_ids_for_hash(db, user_id_hash)
    if matched_user_ids is not None:
        if not matched_user_ids:
            return SessionListResponse(sessions=[], total_count=0)
        base = base.filter(Conversation.user_id.in_(matched_user_ids))

    if date_from:
        base = base.filter(func.date(Conversation.timestamp) >= date_from)
    if date_to:
        base = base.filter(func.date(Conversation.timestamp) <= date_to)

    base = base.group_by(Conversation.session_id)
    total_count = (
        await db.execute(select(func.count()).select_from(base.subquery()))
    ).scalar() or 0

    offset = (page - 1) * limit
    rows = await db.execute(base.order_by(desc("last_time")).offset(offset).limit(limit))

    sessions = []
    open_flags_map: Dict[str, int] = {}

    session_rows = rows.all()
    if session_rows:
        session_ids = [row.session_id for row in session_rows]
        flags_q = (
            select(FlaggedSession.session_id, func.count(FlaggedSession.id))
            .filter(
                FlaggedSession.session_id.in_(session_ids),
                FlaggedSession.status == "open",
            )
            .group_by(FlaggedSession.session_id)
        )
        open_flags_map = {sid: cnt for sid, cnt in await db.execute(flags_q)}

    last_ids = [row.last_id for row in session_rows if row.last_id]
    last_messages_map: Dict[int, Conversation] = {}
    if last_ids:
        conv_rows = await db.execute(
            select(Conversation).filter(Conversation.id.in_(last_ids))
        )
        last_messages_map = {conv.id: conv for conv in conv_rows.scalars().all()}

    for row in session_rows:
        conv = last_messages_map.get(row.last_id)
        last_preview = ""
        last_role = None
        last_text = None
        if conv:
            last_preview = (conv.message or conv.response or "")[:200]
            last_role = "assistant" if conv.response else "user"
            last_text = conv.response or conv.message or ""

        sessions.append(
            SessionListItem(
                session_id=row.session_id,
                user_id_hash=hash_user_id(int(row.user_id)) if row.user_id is not None else "unknown",
                message_count=int(row.message_count or 0),
                first_time=row.first_time,
                last_time=row.last_time,
                last_preview=last_preview,
                last_role=last_role,
                last_text=last_text,
                open_flag_count=open_flags_map.get(row.session_id, 0),
            )
        )

    return SessionListResponse(sessions=sessions, total_count=total_count)


@router.get("/conversation-sessions/export.csv")
async def export_sessions_csv(
    user_id_hash: Optional[str] = Query(None, description="Optional user hash filter"),
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> Response:
    """Export all conversation sessions as CSV (lightweight)."""
    del admin_user
    stmt = select(
        Conversation.session_id,
        Conversation.user_id,
        func.count(Conversation.id).label("message_count"),
        func.min(Conversation.timestamp).label("first_time"),
        func.max(Conversation.timestamp).label("last_time"),
    ).group_by(Conversation.session_id, Conversation.user_id)

    matched_user_ids = await _resolve_user_ids_for_hash(db, user_id_hash)
    if matched_user_ids is not None:
        if not matched_user_ids:
            headers = {"Content-Disposition": "attachment; filename=sessions.csv"}
            return Response(
                content="session_id,user_hash,message_count,first_time,last_time\n",
                media_type="text/csv",
                headers=headers,
            )
        stmt = stmt.filter(Conversation.user_id.in_(matched_user_ids))

    rows = await db.execute(stmt)

    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(["session_id", "user_hash", "message_count", "first_time", "last_time"])
    for sid, uid, cnt, first_t, last_t in rows.all():
        writer.writerow(
            [
                sid,
                hash_user_id(int(uid)) if uid is not None else "unknown",
                int(cnt),
                first_t.isoformat() if first_t else "",
                last_t.isoformat() if last_t else "",
            ]
        )

    buf.seek(0)
    headers = {"Content-Disposition": "attachment; filename=sessions.csv"}
    return Response(content=buf.getvalue(), media_type="text/csv", headers=headers)


@router.get("/conversation-session/{session_id}/export.csv")
async def export_session_csv(
    session_id: str,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> Response:
    """Export a single conversation session as CSV."""
    del admin_user
    conversations = (
        await db.execute(
            select(Conversation)
            .filter(Conversation.session_id == session_id)
            .order_by(asc(Conversation.timestamp))
        )
    ).scalars().all()
    if not conversations:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(["timestamp", "role", "text"])

    for conv in conversations:
        writer.writerow(
            [
                conv.timestamp.isoformat() if conv.timestamp else "",
                "assistant" if conv.response else "user",
                (conv.response or conv.message or "").replace("\n", " "),
            ]
        )

    buf.seek(0)
    headers = {"Content-Disposition": f"attachment; filename=session_{session_id}.csv"}
    return Response(content=buf.getvalue(), media_type="text/csv", headers=headers)


@router.get("/conversation-session/{session_id}/export")
async def export_session_text(
    session_id: str,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> Response:
    """Export a session transcript as plain text."""
    del admin_user
    conversations = (
        await db.execute(
            select(Conversation)
            .filter(Conversation.session_id == session_id)
            .order_by(asc(Conversation.timestamp))
        )
    ).scalars().all()
    if not conversations:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    lines: List[str] = []
    for conv in conversations:
        ts = conv.timestamp.isoformat() if conv.timestamp else ""
        if conv.message:
            lines.append(f"[{ts}] USER: {conv.message}")
        if conv.response:
            lines.append(f"[{ts}] AI: {conv.response}")
        lines.append("")

    headers = {"Content-Disposition": f"attachment; filename=session_{session_id}.txt"}
    return Response(
        content="\n".join(lines),
        media_type="text/plain; charset=utf-8",
        headers=headers,
    )


@router.get("/conversations/{conversation_id}/export")
async def export_conversation_turn(
    conversation_id: int,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> Response:
    """Export a single conversation exchange as plain text."""
    del admin_user
    conv = await db.get(Conversation, conversation_id)
    if not conv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )

    ts = conv.timestamp.isoformat() if conv.timestamp else ""
    parts = []
    if conv.message:
        parts.append(f"[{ts}] USER: {conv.message}")
    if conv.response:
        parts.append(f"[{ts}] AI: {conv.response}")

    headers = {"Content-Disposition": f"attachment; filename=conversation_{conversation_id}.txt"}
    return Response(
        content="\n".join(parts) + "\n",
        media_type="text/plain; charset=utf-8",
        headers=headers,
    )
