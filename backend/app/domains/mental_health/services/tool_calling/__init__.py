"""Tool calling integration for Aika's chat system.

Handles the tool calling loop:
1. Send request to LLM with tools
2. If LLM requests tool calls, execute them
3. Send tool results back to LLM
4. Repeat until LLM provides final response
"""
from __future__ import annotations

from app.core import llm

from .executor import (
    _check_and_execute_tool_calls,
    _execute_one_tool_call,
    execute_manual_tool_call,
)
from .generation import generate_with_tools
from .streaming import _generate_streaming_with_tools
from .tool_selection import (
    DEFAULT_TOOL_TIMEOUT,
    MAX_TOOL_ITERATIONS,
    StreamCallback,
    _latest_user_message,
    _select_tool_subset_from_message,
    _should_use_tools,
)

__all__ = [
    "llm",
    "StreamCallback",
    "MAX_TOOL_ITERATIONS",
    "DEFAULT_TOOL_TIMEOUT",
    "_latest_user_message",
    "_select_tool_subset_from_message",
    "_should_use_tools",
    "_execute_one_tool_call",
    "_check_and_execute_tool_calls",
    "_generate_streaming_with_tools",
    "generate_with_tools",
    "execute_manual_tool_call",
]
