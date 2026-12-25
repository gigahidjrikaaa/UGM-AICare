"""Counselor-scoped conversation session CSV and plain-text exports."""

from __future__ import annotations

import csv
from datetime import date
from io import StringIO
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.domains.mental_health.models import Conversation
from app.models.user import User
from app.routes.admin.utils import hash_user_id

from .helpers import (
    _get_counselor_conversation_scope,
    _resolve_user_ids_for_hash,
    require_counselor,
)

router = APIRouter()


@router.get("/conversation-sessions/export.csv")
async def export_counselor_sessions_csv(
    session_search: Optional[str] = Query(None),
    user_id_hash: Optional[str] = Query(None, description="Optional user hash filter"),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
) -> Response:
    """Export counselor-scoped conversation sessions as CSV."""
    import app.domains.mental_health.routes.counselor as _counselor_pkg

    profile = await _counselor_pkg.get_counselor_profile(current_user, db)
    session_scope, user_scope = await _get_counselor_conversation_scope(profile, db)

    headers = {"Content-Disposition": "attachment; filename=counselor_sessions.csv"}
    if not session_scope:
        return Response(
            content="session_id,user_hash,message_count,first_time,last_time\n",
            media_type="text/csv",
            headers=headers,
        )

    statement = select(
        Conversation.session_id,
        Conversation.user_id,
        func.count(Conversation.id).label("message_count"),
        func.min(Conversation.timestamp).label("first_time"),
        func.max(Conversation.timestamp).label("last_time"),
    ).where(Conversation.session_id.in_(session_scope))

    if session_search:
        statement = statement.where(Conversation.session_id.ilike(f"%{session_search}%"))

    matched_user_ids = _resolve_user_ids_for_hash(user_id_hash, user_scope)
    if matched_user_ids is not None:
        if not matched_user_ids:
            return Response(
                content="session_id,user_hash,message_count,first_time,last_time\n",
                media_type="text/csv",
                headers=headers,
            )
        statement = statement.where(Conversation.user_id.in_(matched_user_ids))

    if date_from:
        statement = statement.where(func.date(Conversation.timestamp) >= date_from)
    if date_to:
        statement = statement.where(func.date(Conversation.timestamp) <= date_to)

    statement = statement.group_by(Conversation.session_id, Conversation.user_id)
    rows = (await db.execute(statement)).all()

    buffer = StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["session_id", "user_hash", "message_count", "first_time", "last_time"])
    for row_session_id, row_user_id, message_count, first_time, last_time in rows:
        writer.writerow(
            [
                str(row_session_id),
                hash_user_id(int(row_user_id)) if row_user_id is not None else "unknown",
                int(message_count),
                first_time.isoformat() if first_time else "",
                last_time.isoformat() if last_time else "",
            ]
        )

    buffer.seek(0)
    return Response(content=buffer.getvalue(), media_type="text/csv", headers=headers)


@router.get("/conversation-session/{session_id}/export.csv")
async def export_counselor_session_csv(
    session_id: str,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
) -> Response:
    """Export one counselor-scoped conversation session as CSV."""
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

    buffer = StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["timestamp", "role", "text"])

    for conversation in conversations:
        writer.writerow(
            [
                conversation.timestamp.isoformat() if conversation.timestamp else "",
                "assistant" if conversation.response else "user",
                (conversation.response or conversation.message or "").replace("\n", " "),
            ]
        )

    buffer.seek(0)
    headers = {"Content-Disposition": f"attachment; filename=session_{session_id}.csv"}
    return Response(content=buffer.getvalue(), media_type="text/csv", headers=headers)


@router.get("/conversation-session/{session_id}/export")
async def export_counselor_session_text(
    session_id: str,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
) -> Response:
    """Export one counselor-scoped conversation session as plain text."""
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

    transcript_lines: list[str] = []
    for conversation in conversations:
        timestamp = conversation.timestamp.isoformat() if conversation.timestamp else ""
        if conversation.message:
            transcript_lines.append(f"[{timestamp}] USER: {conversation.message}")
        if conversation.response:
            transcript_lines.append(f"[{timestamp}] AI: {conversation.response}")
        transcript_lines.append("")

    headers = {"Content-Disposition": f"attachment; filename=session_{session_id}.txt"}
    return Response(
        content="\n".join(transcript_lines),
        media_type="text/plain; charset=utf-8",
        headers=headers,
    )
