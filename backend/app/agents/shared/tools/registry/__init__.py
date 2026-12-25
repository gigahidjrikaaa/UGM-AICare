"""
Tool Registry System with Decorator Pattern.

Provides the centralized registry for all Aika tools, auto-generating Gemini
function calling schemas and routing validated tool execution.
"""
from __future__ import annotations

from .executor import execute_tool
from .schema import (
    _is_expected_type,
    _resolve_tool_name,
    _validate_tool_args,
    generate_gemini_tools,
    get_tool_schema,
)
from .store import (
    _TOOL_REGISTRY,
    get_all_tools,
    get_tool,
    get_tool_count,
    get_tool_names,
    get_tools_by_category,
    print_registry_summary,
    register_tool,
    validate_registry,
)

__all__ = [
    "_TOOL_REGISTRY",
    "_is_expected_type",
    "_resolve_tool_name",
    "_validate_tool_args",
    "register_tool",
    "get_tool",
    "get_all_tools",
    "get_tools_by_category",
    "get_tool_names",
    "get_tool_count",
    "generate_gemini_tools",
    "get_tool_schema",
    "execute_tool",
    "print_registry_summary",
    "validate_registry",
]
