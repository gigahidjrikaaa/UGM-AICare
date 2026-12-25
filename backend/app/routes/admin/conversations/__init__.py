"""Conversation and session endpoints for the admin panel."""
from __future__ import annotations

from fastapi import APIRouter

from .assessments_routes import (
    get_conversation_assessment,
    list_conversation_assessments,
    router as assessments_router,
    trigger_conversation_assessment,
)
from .conversations_routes import (
    get_conversation_detail,
    get_conversations,
    get_conversations_summary,
    router as conversations_router,
)
from .helpers import (
    _build_assessment_response,
    _compute_conversation_stats,
    _compute_simple_sentiment,
    _fetch_latest_journal_entry,
    _resolve_user_ids_for_hash,
)
from .sessions_routes import (
    export_conversation_turn,
    export_session_csv,
    export_session_text,
    export_sessions_csv,
    get_conversation_session_detail,
    list_conversation_sessions,
    router as sessions_router,
)

router = APIRouter(tags=["Admin - Conversations"])
router.include_router(conversations_router)
router.include_router(assessments_router)
router.include_router(sessions_router)

__all__ = [
    "router",
    "_resolve_user_ids_for_hash",
    "_fetch_latest_journal_entry",
    "_build_assessment_response",
    "_compute_simple_sentiment",
    "_compute_conversation_stats",
    "get_conversations",
    "get_conversations_summary",
    "get_conversation_detail",
    "list_conversation_assessments",
    "get_conversation_assessment",
    "trigger_conversation_assessment",
    "get_conversation_session_detail",
    "list_conversation_sessions",
    "export_sessions_csv",
    "export_session_csv",
    "export_session_text",
    "export_conversation_turn",
]
