"""Conversation history and summary retrieval tools."""
from __future__ import annotations

import logging
from typing import Any, Dict, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.shared.tools.registry import register_tool
from app.domains.mental_health.models import Conversation

from .helpers import MAX_MESSAGES

logger = logging.getLogger(__name__)


@register_tool(
    name="get_conversation_history",
    description="Get recent messages from a conversation in chronological order. Returns sender info and message content. SENSITIVE DATA.",
    parameters={
        "type": "object",
        "properties": {
            "conversation_id": {
                "type": "string",
                "description": "Conversation ID to retrieve messages from",
            },
            "limit": {
                "type": "integer",
                "description": "Maximum number of messages to return (default 50, max 50)",
                "default": 50,
            },
        },
        "required": ["conversation_id"],
    },
    category="conversation",
    requires_db=True,
    requires_user_id=False,
)
async def get_conversation_history(
    db: AsyncSession,
    conversation_id: str,
    limit: int = MAX_MESSAGES,
    **kwargs,
) -> Dict[str, Any]:
    """
    Get recent messages from a conversation.

    Returns messages in chronological order with sender info.
    SENSITIVE DATA - contains user messages.
    """
    try:
        if limit > MAX_MESSAGES:
            limit = MAX_MESSAGES

        query = (
            select(Conversation)
            .where(Conversation.conversation_id == conversation_id)
            .order_by(Conversation.timestamp.asc())
            .limit(limit)
        )

        result = await db.execute(query)
        turns = result.scalars().all()

        message_list = []
        for turn in turns:
            turn_ts = turn.timestamp.isoformat() if turn.timestamp else None
            message_list.append(
                {
                    "role": "user",
                    "content": turn.message,
                    "timestamp": turn_ts,
                    "session_id": turn.session_id,
                }
            )
            message_list.append(
                {
                    "role": "assistant",
                    "content": turn.response,
                    "timestamp": turn_ts,
                    "session_id": turn.session_id,
                }
            )

        conv_query = (
            select(Conversation)
            .where(Conversation.conversation_id == conversation_id)
            .order_by(Conversation.timestamp.asc())
            .limit(1)
        )
        conv_result = await db.execute(conv_query)
        conversation = conv_result.scalar_one_or_none()

        logger.info(f"✅ Retrieved {len(message_list)} messages from conversation {conversation_id}")

        return {
            "success": True,
            "conversation_id": conversation_id,
            "session_id": conversation.session_id if conversation else None,
            "total_messages": len(message_list),
            "messages": message_list,
        }

    except Exception as e:
        logger.error(f"❌ Error getting conversation history for {conversation_id}: {e}")
        return {
            "success": False,
            "error": str(e),
            "conversation_id": conversation_id,
        }


@register_tool(
    name="get_conversation_summary",
    description="Get AI-generated summary of a conversation. Returns overview of conversation topics and key points. SENSITIVE DATA.",
    parameters={
        "type": "object",
        "properties": {
            "conversation_id": {
                "type": "string",
                "description": "Conversation ID to get summary for",
            }
        },
        "required": ["conversation_id"],
    },
    category="conversation",
    requires_db=True,
    requires_user_id=False,
)
async def get_conversation_summary(
    db: AsyncSession,
    conversation_id: str,
    requester_user_id: Optional[int] = None,
    requester_role: Optional[str] = None,
    **kwargs,
) -> Dict[str, Any]:
    """
    Get AI-generated summary of a conversation.

    Returns summary stored in conversation metadata, or generates one
    from recent messages if not available.
    SENSITIVE DATA - conversation content.
    """
    try:
        from app.domains.mental_health.services.counselor_scope import (
            check_counselor_tool_access,
            tool_access_denied,
        )

        _access = await check_counselor_tool_access(
            db, requester_user_id, requester_role, conversation_id=str(conversation_id)
        )
        if not _access.allowed:
            logger.warning("Tool access denied: get_conversation_summary (%s)", _access.reason)
            return tool_access_denied(_access.reason)

        query = (
            select(Conversation)
            .where(Conversation.conversation_id == conversation_id)
            .order_by(Conversation.timestamp.asc())
        )
        result = await db.execute(query)
        turns = result.scalars().all()

        if not turns:
            logger.warning(f"⚠️ Conversation {conversation_id} not found")
            return {
                "success": False,
                "error": f"Conversation {conversation_id} not found",
                "conversation_id": conversation_id,
            }

        total_turns = len(turns)
        first_ts = turns[0].timestamp
        last_ts = turns[-1].timestamp
        latest_topic_hint = (turns[-1].message or "").strip()[:120]

        summary = (
            f"Conversation with {total_turns} turn(s). "
            f"Latest topic hint: {latest_topic_hint or 'n/a'}."
        )

        logger.info(f"✅ Retrieved summary for conversation {conversation_id}")

        return {
            "success": True,
            "conversation_id": conversation_id,
            "session_id": turns[0].session_id,
            "summary": summary,
            "created_at": first_ts.isoformat() if first_ts else None,
            "updated_at": last_ts.isoformat() if last_ts else None,
            "turn_count": total_turns,
        }

    except Exception as e:
        logger.error(f"❌ Error getting conversation summary for {conversation_id}: {e}")
        return {
            "success": False,
            "error": str(e),
            "conversation_id": conversation_id,
        }
