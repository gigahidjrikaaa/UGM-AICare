"""Aika Streaming Endpoint package - Progressive Agent Execution Updates."""
from __future__ import annotations

from app.agents.aika_orchestrator_graph import get_aika_agent
from app.agents.execution_tracker import execution_tracker
from app.core.events import emit_agent_event
from app.services.ai_memory_facts_service import (
    list_user_fact_texts_for_agent,
    remember_from_user_message,
)
from app.services.user_event_service import record_user_event

from .endpoint import aika_stream_endpoint, router
from .formatting import (
    AGENT_NAMES,
    AGENT_STATUS_MESSAGES,
    _build_reasoning_payload,
    _chunk_response_text,
    _sanitize_reasoning_text,
)
from .runner import stream_aika_execution

__all__ = [
    "AGENT_NAMES",
    "AGENT_STATUS_MESSAGES",
    "_build_reasoning_payload",
    "_chunk_response_text",
    "_sanitize_reasoning_text",
    "aika_stream_endpoint",
    "emit_agent_event",
    "execution_tracker",
    "get_aika_agent",
    "list_user_fact_texts_for_agent",
    "record_user_event",
    "remember_from_user_message",
    "router",
    "stream_aika_execution",
]
