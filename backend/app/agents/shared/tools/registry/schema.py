"""Gemini schema generation, tool name resolution, and argument validation."""
from __future__ import annotations

import logging
from typing import Any, Dict, Optional

from .store import _TOOL_REGISTRY, get_tool

logger = logging.getLogger(__name__)


def generate_gemini_tools():
    """
    Generate Gemini function calling schemas from registered tools.

    Returns:
        List of Gemini Tool objects ready for API calls
    """
    from google.genai import types

    gemini_tools = []

    for _tool_name, tool_config in _TOOL_REGISTRY.items():
        gemini_tools.append(
            types.Tool(
                function_declarations=[
                    types.FunctionDeclaration(
                        name=tool_config["name"],
                        description=tool_config["description"],
                        parameters=tool_config["parameters"],
                    )
                ]
            )
        )

    logger.info(f"📡 Generated {len(gemini_tools)} Gemini tool schemas")
    return gemini_tools


def get_tool_schema(name: str) -> Optional[Dict[str, Any]]:
    """
    Get tool schema (for LangGraph integration).

    Returns schema dict with name, description, parameters.
    """
    tool = get_tool(name)
    if not tool:
        return None

    return {
        "name": tool["name"],
        "description": tool["description"],
        "parameters": tool["parameters"],
    }


def _resolve_tool_name(tool_name: str) -> str:
    """Resolve incoming tool names to a registered canonical name.

    Supports:
    - exact matches
    - one deterministic alias prefix (`get_user_*` -> `get_*`)

    SECURITY: fuzzy "close-match typo recovery" was removed. Silently
    executing a DIFFERENT tool because its name scored 0.86 similarity is
    indefensible in a mental-health context. Unknown names now resolve
    to themselves and fail loudly in execute_tool().
    """
    if tool_name in _TOOL_REGISTRY:
        return tool_name

    if tool_name.startswith("get_user_"):
        candidate = "get_" + tool_name[len("get_user_"):]
        if candidate in _TOOL_REGISTRY:
            return candidate

    return tool_name


def _is_expected_type(expected: str, value: Any) -> bool:
    if expected == "string":
        return isinstance(value, str)
    if expected == "integer":
        return isinstance(value, int) and not isinstance(value, bool)
    if expected == "number":
        return isinstance(value, (int, float)) and not isinstance(value, bool)
    if expected == "boolean":
        return isinstance(value, bool)
    if expected == "object":
        return isinstance(value, dict)
    if expected == "array":
        return isinstance(value, list)
    return True


def _validate_tool_args(schema: Dict[str, Any], args: Dict[str, Any]) -> list[str]:
    errors: list[str] = []

    schema_type = schema.get("type")
    if schema_type == "object":
        if not isinstance(args, dict):
            return ["Arguments must be an object"]

        required = schema.get("required", [])
        for key in required:
            if key not in args:
                errors.append(f"Missing required field: {key}")

        properties = schema.get("properties", {})
        for key, value in args.items():
            prop = properties.get(key)
            if not prop:
                continue
            expected = prop.get("type")
            if expected and not _is_expected_type(expected, value):
                errors.append(f"Invalid type for {key}: expected {expected}")
            if "enum" in prop and value not in prop["enum"]:
                errors.append(f"Invalid value for {key}: must be one of {prop['enum']}")
            if expected == "array" and isinstance(value, list):
                item_type = (prop.get("items") or {}).get("type")
                if item_type:
                    for idx, item in enumerate(value):
                        if not _is_expected_type(item_type, item):
                            errors.append(
                                f"Invalid type for {key}[{idx}]: expected {item_type}"
                            )
                            break
    elif schema_type:
        if not _is_expected_type(schema_type, args):
            errors.append(f"Invalid argument type: expected {schema_type}")

    return errors
