"""
Conversation Tools - Chat History and Context Management.

Provides tools for accessing conversation history, summaries, search,
engagement statistics, and manual STA analysis triggers.
"""
from __future__ import annotations

from .analysis_trigger import trigger_conversation_analysis
from .helpers import (
    MAX_CONVERSATIONS,
    MAX_MESSAGES,
    MAX_SEARCH_RESULTS,
    MESSAGE_PREVIEW_LENGTH,
    _coerce_user_id,
)
from .history import get_conversation_history, get_conversation_summary
from .search_and_stats import get_conversation_stats, search_conversations

__all__ = [
    "MAX_MESSAGES",
    "MAX_CONVERSATIONS",
    "MAX_SEARCH_RESULTS",
    "MESSAGE_PREVIEW_LENGTH",
    "_coerce_user_id",
    "get_conversation_history",
    "get_conversation_summary",
    "search_conversations",
    "get_conversation_stats",
    "trigger_conversation_analysis",
]
