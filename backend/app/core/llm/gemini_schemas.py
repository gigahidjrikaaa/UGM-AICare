"""Gemini SDK history and tool schema conversion helpers."""
from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional, cast

from google.genai import types

logger = logging.getLogger(__name__)


def _convert_history_to_contents(history: List[Dict[str, str]]) -> List[types.Content]:
    """Convert generic history format to new SDK Content objects."""
    contents: List[types.Content] = []
    for msg in history:
        role = msg.get("role")
        content = msg.get("content")
        if not content:
            continue

        if role == "system":
            continue

        gemini_role = "model" if role == "assistant" else "user"
        contents.append(
            types.Content(
                role=gemini_role,
                parts=[types.Part.from_text(text=content)],
            )
        )
    return contents


def _convert_tool_schemas_for_new_sdk(tool_wrappers: List[Dict[str, Any]]) -> List[types.Tool]:
    """Convert tool schemas to new google-genai SDK Tool objects."""
    schema_allowed_fields = {
        "type",
        "description",
        "properties",
        "required",
        "items",
        "enum",
        "format",
    }
    function_allowed_fields = {"name", "description", "parameters"}

    def convert_types_to_lowercase(obj: Any) -> Any:
        if isinstance(obj, dict):
            result = {}
            for key, value in obj.items():
                if key == "type" and isinstance(value, str):
                    result[key] = value.lower()
                else:
                    result[key] = convert_types_to_lowercase(value)
            return result
        if isinstance(obj, list):
            return [convert_types_to_lowercase(item) for item in obj]
        return obj

    def clean_schema(schema: Any, path: str = "") -> Any:
        if isinstance(schema, dict):
            cleaned = {}
            for key, value in schema.items():
                if key in schema_allowed_fields:
                    if key == "properties" and isinstance(value, dict):
                        cleaned[key] = {
                            k: clean_schema(v, f"{path}.{k}") for k, v in value.items()
                        }
                    elif key == "items" and isinstance(value, dict):
                        cleaned[key] = clean_schema(value, f"{path}.items")
                    else:
                        cleaned[key] = value
                else:
                    logger.debug(
                        f"Removing non-standard Schema field '{key}' from {path or 'root'}"
                    )
            return cleaned
        if isinstance(schema, list):
            return [clean_schema(item, path) for item in schema]
        return schema

    def clean_function_declaration(func_decl: Dict[str, Any]) -> Dict[str, Any]:
        cleaned = {}
        tool_name = func_decl.get("name", "unknown")
        for key, value in func_decl.items():
            if key in function_allowed_fields:
                if key == "parameters" and isinstance(value, dict):
                    cleaned[key] = clean_schema(value, f"tool:{tool_name}")
                else:
                    cleaned[key] = value
            else:
                logger.debug(
                    f"Removing non-standard FunctionDeclaration field '{key}' from tool '{tool_name}'"
                )
        return cleaned

    result: List[types.Tool] = []
    for wrapper in tool_wrappers:
        if "function_declarations" not in wrapper:
            logger.warning(f"Tool wrapper missing 'function_declarations': {wrapper}")
            continue

        func_decls_list: List[types.FunctionDeclaration] = []
        for decl in wrapper["function_declarations"]:
            converted = convert_types_to_lowercase(decl)
            cleaned = clean_function_declaration(converted)
            try:
                func_decl = types.FunctionDeclaration(
                    name=cleaned["name"],
                    description=cleaned.get("description", ""),
                    parameters=cleaned.get("parameters", {}),
                )
                func_decls_list.append(func_decl)
            except Exception as e:
                logger.error(
                    f"Failed to create FunctionDeclaration for {cleaned.get('name')}: {e}"
                )
                continue

        if func_decls_list:
            result.append(types.Tool(function_declarations=func_decls_list))

    logger.debug(
        f"Converted {len(tool_wrappers)} tool wrappers to {len(result)} Tool objects for new SDK"
    )
    return result


def _normalize_tools_for_generate_config(
    tools: Optional[List[Any]],
) -> Optional[List[types.Tool]]:
    if not tools:
        return None
    if isinstance(tools[0], types.Tool):
        return cast(List[types.Tool], tools)
    return _convert_tool_schemas_for_new_sdk(tools)


def default_safety_settings() -> list[types.SafetySetting]:
    """Return standard Gemini safety settings."""
    return [
        types.SafetySetting(
            category=types.HarmCategory.HARM_CATEGORY_HARASSMENT,
            threshold=types.HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
        ),
        types.SafetySetting(
            category=types.HarmCategory.HARM_CATEGORY_HATE_SPEECH,
            threshold=types.HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
        ),
        types.SafetySetting(
            category=types.HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
            threshold=types.HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
        ),
        types.SafetySetting(
            category=types.HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
            threshold=types.HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
        ),
    ]
