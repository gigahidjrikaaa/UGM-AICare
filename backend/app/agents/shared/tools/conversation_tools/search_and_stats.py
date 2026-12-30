"""Conversation keyword search and engagement statistics tools."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Any, Dict, Optional

from sqlalchemy import and_, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.shared.tools.registry import register_tool
from app.domains.mental_health.models import Conversation

from .helpers import MAX_SEARCH_RESULTS, MESSAGE_PREVIEW_LENGTH, _coerce_user_id

logger = logging.getLogger(__name__)


@register_tool(
    name="search_conversations",
    description="Search across user's conversation history by keywords. Returns matching conversations with previews. SENSITIVE DATA.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "string",
                "description": "User ID to search conversations for",
            },
            "query": {
                "type": "string",
                "description": "Search query string to look for in messages",
            },
            "limit": {
                "type": "integer",
                "description": "Maximum number of results to return (default 20, max 20)",
                "default": 20,
            },
        },
        "required": ["user_id", "query"],
    },
    category="conversation",
    requires_db=True,
    requires_user_id=False,
)
async def search_conversations(
    db: AsyncSession,
    user_id: str,
    query: str,
    limit: int = MAX_SEARCH_RESULTS,
    requester_user_id: Optional[int] = None,
    requester_role: Optional[str] = None,
    **kwargs,
) -> Dict[str, Any]:
    """
    Search across user's conversation history.

    Searches message content for keywords and returns matching conversations.
    SENSITIVE DATA - searches user messages.
    """
    try:
        from app.domains.mental_health.services.counselor_scope import (
            check_counselor_tool_access,
            tool_access_denied,
        )

        try:
            _target_patient = int(user_id)
        except (TypeError, ValueError):
            _target_patient = None

        _access = await check_counselor_tool_access(
            db, requester_user_id, requester_role, patient_user_id=_target_patient
        )
        if not _access.allowed:
            logger.warning("Tool access denied: search_conversations/get_conversation_stats (%s)", _access.reason)
            return tool_access_denied(_access.reason)
        if limit > MAX_SEARCH_RESULTS:
            limit = MAX_SEARCH_RESULTS

        normalized_user_id = _coerce_user_id(user_id)
        if normalized_user_id is None:
            return {
                "success": False,
                "error": "Invalid user_id",
                "user_id": user_id,
                "query": query,
            }

        search_pattern = f"%{query}%"

        msg_query = (
            select(Conversation.conversation_id, func.count(Conversation.id).label("match_count"))
            .where(
                and_(
                    Conversation.user_id == normalized_user_id,
                    or_(
                        Conversation.message.ilike(search_pattern),
                        Conversation.response.ilike(search_pattern),
                    ),
                )
            )
            .group_by(Conversation.conversation_id)
            .order_by(desc("match_count"))
            .limit(limit)
        )

        result = await db.execute(msg_query)
        conversation_matches = result.all()

        conv_ids = [conv_id for conv_id, _ in conversation_matches]
        latest_by_conv_id: dict[str, Conversation] = {}
        if conv_ids:
            ranked = (
                select(
                    Conversation.id.label("row_id"),
                    func.row_number()
                    .over(
                        partition_by=Conversation.conversation_id,
                        order_by=(desc(Conversation.timestamp), desc(Conversation.id)),
                    )
                    .label("rn"),
                )
                .where(Conversation.conversation_id.in_(conv_ids))
                .subquery()
            )
            conv_result = await db.execute(
                select(Conversation)
                .join(ranked, Conversation.id == ranked.c.row_id)
                .where(ranked.c.rn == 1)
            )
            latest_by_conv_id = {
                conv.conversation_id: conv for conv in conv_result.scalars().all()
            }

        search_results = []
        for conv_id, match_count in conversation_matches:
            conversation = latest_by_conv_id.get(conv_id)

            if conversation:
                preview_source = conversation.message or conversation.response or ""
                preview = preview_source[:MESSAGE_PREVIEW_LENGTH]
                if len(preview_source) > MESSAGE_PREVIEW_LENGTH:
                    preview += "..."

                search_results.append({
                    "conversation_id": str(conversation.conversation_id),
                    "session_id": conversation.session_id,
                    "match_count": match_count,
                    "preview": preview,
                    "created_at": conversation.timestamp.isoformat() if conversation.timestamp else None,
                })

        logger.info(f"✅ Found {len(search_results)} conversations matching '{query}' for user {user_id}")

        return {
            "success": True,
            "user_id": user_id,
            "query": query,
            "total_results": len(search_results),
            "results": search_results,
        }

    except Exception as e:
        logger.error(f"❌ Error searching conversations for user {user_id}: {e}")
        return {
            "success": False,
            "error": str(e),
            "user_id": user_id,
            "query": query,
        }


@register_tool(
    name="get_conversation_stats",
    description="Get conversation statistics for user (total conversations, message count, averages). Used for engagement tracking.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "string",
                "description": "User ID to get conversation stats for",
            },
            "days": {
                "type": "integer",
                "description": "Number of days to analyze (default 30)",
                "default": 30,
            },
        },
        "required": ["user_id"],
    },
    category="conversation",
    requires_db=True,
    requires_user_id=False,
)
async def get_conversation_stats(
    db: AsyncSession,
    user_id: str,
    days: int = 30,
    requester_user_id: Optional[int] = None,
    requester_role: Optional[str] = None,
    **kwargs,
) -> Dict[str, Any]:
    """
    Get conversation statistics for user.

    Returns metrics like total conversations, message count, avg length, etc.
    Used for engagement tracking.
    """
    try:
        from app.domains.mental_health.services.counselor_scope import (
            check_counselor_tool_access,
            tool_access_denied,
        )

        try:
            _target_patient = int(user_id)
        except (TypeError, ValueError):
            _target_patient = None

        _access = await check_counselor_tool_access(
            db, requester_user_id, requester_role, patient_user_id=_target_patient
        )
        if not _access.allowed:
            logger.warning("Tool access denied: search_conversations/get_conversation_stats (%s)", _access.reason)
            return tool_access_denied(_access.reason)
        normalized_user_id = _coerce_user_id(user_id)
        if normalized_user_id is None:
            return {
                "success": False,
                "error": "Invalid user_id",
                "user_id": user_id,
            }

        start_date = datetime.utcnow() - timedelta(days=days)

        conv_query = (
            select(func.count(func.distinct(Conversation.conversation_id)))
            .where(
                and_(
                    Conversation.user_id == normalized_user_id,
                    Conversation.timestamp >= start_date,
                )
            )
        )
        conv_result = await db.execute(conv_query)
        conversation_count = conv_result.scalar()

        msg_query = (
            select(func.count(Conversation.id))
            .where(
                and_(
                    Conversation.user_id == normalized_user_id,
                    Conversation.timestamp >= start_date,
                )
            )
        )
        msg_result = await db.execute(msg_query)
        turn_count = msg_result.scalar()

        conversation_count = conversation_count or 0
        turn_count = turn_count or 0
        user_message_count = turn_count
        assistant_message_count = turn_count
        message_count = user_message_count + assistant_message_count

        avg_messages_per_conversation = (
            message_count / conversation_count if conversation_count > 0 else 0
        )

        logger.info(f"✅ Retrieved conversation stats for user {user_id}: {conversation_count} conversations, {message_count} messages")

        return {
            "success": True,
            "user_id": user_id,
            "period_days": days,
            "total_conversations": conversation_count,
            "total_messages": message_count,
            "user_messages": user_message_count,
            "assistant_messages": assistant_message_count,
            "avg_messages_per_conversation": round(avg_messages_per_conversation, 1),
        }

    except Exception as e:
        logger.error(f"❌ Error getting conversation stats for user {user_id}: {e}")
        return {
            "success": False,
            "error": str(e),
            "user_id": user_id,
        }
