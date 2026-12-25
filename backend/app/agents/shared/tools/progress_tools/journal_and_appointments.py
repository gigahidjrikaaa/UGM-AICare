"""Constants and journal/appointment history tools for progress tracking."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Any, Dict, Optional

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.shared.tools.registry import register_tool
from app.domains.mental_health.models import Appointment, JournalEntry

logger = logging.getLogger(__name__)

# Constants
MAX_JOURNAL_ENTRIES = 20
MAX_APPOINTMENTS = 10
MAX_QUESTS = 20
MAX_BADGES = 50
MAX_JOURNAL_CONTENT_LENGTH = 300


@register_tool(
    name="get_journal_entries",
    description="Get user's recent journal entries. Use to understand user's mood patterns, recent experiences, and emotional state. Can search by keywords.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "integer",
                "description": "The user's ID",
            },
            "days": {
                "type": "integer",
                "description": "Number of days to look back (default 30, max 90)",
            },
            "keywords": {
                "type": "string",
                "description": "Optional keywords to search for in journal content",
            },
            "limit": {
                "type": "integer",
                "description": f"Maximum entries to return (default {MAX_JOURNAL_ENTRIES})",
            },
        },
        "required": ["user_id"],
    },
    category="progress_tracking",
    requires_db=True,
    requires_user_id=False,
)
async def get_journal_entries(
    db: AsyncSession,
    user_id: int,
    days: int = 30,
    keywords: Optional[str] = None,
    limit: int = MAX_JOURNAL_ENTRIES,
    **kwargs,
) -> Dict[str, Any]:
    """Get user's recent journal entries."""
    try:
        bounded_days = max(1, min(days, 90))
        bounded_limit = max(1, min(limit, MAX_JOURNAL_ENTRIES))
        cutoff_date = datetime.utcnow() - timedelta(days=bounded_days)

        query = select(
            JournalEntry.id,
            JournalEntry.content,
            JournalEntry.created_at,
            JournalEntry.entry_date,
            JournalEntry.word_count,
        ).where(
            JournalEntry.user_id == user_id,
            JournalEntry.created_at >= cutoff_date,
        )

        if keywords:
            query = query.where(JournalEntry.content.ilike(f"%{keywords}%"))

        query = query.order_by(desc(JournalEntry.created_at)).limit(bounded_limit)

        result = await db.execute(query)
        entries = result.mappings().all()

        return {
            "user_id": user_id,
            "total_entries": len(entries),
            "days_searched": bounded_days,
            "keywords": keywords,
            "entries": [
                {
                    "id": entry["id"],
                    "content": entry["content"][:MAX_JOURNAL_CONTENT_LENGTH] if entry["content"] else "",
                    "content_truncated": len(entry["content"] or "") > MAX_JOURNAL_CONTENT_LENGTH,
                    "entry_date": entry["entry_date"].isoformat() if entry["entry_date"] else None,
                    "word_count": entry["word_count"] or 0,
                    "created_at": entry["created_at"].isoformat() if entry["created_at"] else None,
                }
                for entry in entries
            ],
        }
    except Exception as e:
        logger.error(f"Error fetching journal entries for user {user_id}: {e}")
        return {
            "error": str(e),
            "user_id": user_id,
        }


@register_tool(
    name="get_appointment_history",
    description="Get user's counseling appointment history. Shows scheduled, completed, and cancelled appointments with counselors.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "integer",
                "description": "The user's ID",
            },
            "status": {
                "type": "string",
                "description": "Filter by status: all, pending, completed, cancelled (default: all)",
                "enum": ["all", "pending", "completed", "cancelled"],
            },
            "limit": {
                "type": "integer",
                "description": f"Maximum appointments to return (default {MAX_APPOINTMENTS})",
            },
        },
        "required": ["user_id"],
    },
    category="progress_tracking",
    requires_db=True,
    requires_user_id=False,
)
async def get_appointment_history(
    db: AsyncSession,
    user_id: int,
    status: str = "all",
    limit: int = MAX_APPOINTMENTS,
    **kwargs,
) -> Dict[str, Any]:
    """Get user's counseling appointment history."""
    try:
        query = select(Appointment).where(Appointment.user_id == user_id)

        if status != "all":
            query = query.where(Appointment.status == status)

        query = query.order_by(desc(Appointment.scheduled_at)).limit(limit)

        result = await db.execute(query)
        appointments = result.scalars().all()

        return {
            "user_id": user_id,
            "total_appointments": len(appointments),
            "status_filter": status,
            "appointments": [
                {
                    "id": apt.id,
                    "counselor_id": apt.counselor_id,
                    "scheduled_at": apt.scheduled_at.isoformat() if apt.scheduled_at else None,
                    "status": apt.status,
                    "notes": apt.notes,
                    "created_at": apt.created_at.isoformat() if apt.created_at else None,
                }
                for apt in appointments
            ],
        }
    except Exception as e:
        logger.error(f"Error fetching appointments for user {user_id}: {e}")
        return {
            "error": str(e),
            "user_id": user_id,
        }
