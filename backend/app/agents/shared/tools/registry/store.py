"""Core registry storage, decorator, and introspection helpers for Aika tools."""
from __future__ import annotations

import logging
from functools import wraps
from typing import Any, Callable, Dict, Optional

logger = logging.getLogger(__name__)

# ============================================================================
# GLOBAL TOOL REGISTRY
# ============================================================================

_TOOL_REGISTRY: Dict[str, Dict[str, Any]] = {}


# ============================================================================
# DECORATOR: @register_tool
# ============================================================================

def register_tool(
    name: str,
    description: str,
    parameters: Dict[str, Any],
    category: str = "general",
    requires_db: bool = True,
    requires_user_id: bool = True,
):
    """
    Decorator to register a tool with the Aika tool system.

    Args:
        name: Tool name (must be unique)
        description: Detailed description for Gemini to understand when to use
        parameters: JSON Schema for tool parameters
        category: Tool category (agent, scheduling, user, analytics, etc.)
        requires_db: Whether tool needs database session
        requires_user_id: Whether tool needs user_id

    Returns:
        Decorated function registered in global tool registry
    """
    def decorator(func: Callable) -> Callable:
        if name in _TOOL_REGISTRY:
            logger.warning(f"Tool '{name}' is already registered. Overwriting...")

        _TOOL_REGISTRY[name] = {
            "name": name,
            "description": description,
            "parameters": parameters,
            "category": category,
            "requires_db": requires_db,
            "requires_user_id": requires_user_id,
            "handler": func,
        }

        logger.debug(f"✅ Registered tool: {name} (category: {category})")

        @wraps(func)
        async def wrapper(*args, **kwargs):
            return await func(*args, **kwargs)

        return wrapper

    return decorator


# ============================================================================
# REGISTRY ACCESS FUNCTIONS
# ============================================================================

def get_tool(name: str) -> Optional[Dict[str, Any]]:
    """Get tool configuration by name."""
    return _TOOL_REGISTRY.get(name)


def get_all_tools() -> Dict[str, Dict[str, Any]]:
    """Get all registered tools."""
    return _TOOL_REGISTRY.copy()


def get_tools_by_category(category: str) -> Dict[str, Dict[str, Any]]:
    """Get all tools in a specific category."""
    return {
        name: config
        for name, config in _TOOL_REGISTRY.items()
        if config["category"] == category
    }


def get_tool_names() -> list[str]:
    """Get list of all registered tool names."""
    return list(_TOOL_REGISTRY.keys())


def get_tool_count() -> int:
    """Get total number of registered tools."""
    return len(_TOOL_REGISTRY)


# ============================================================================
# UTILITY & VALIDATION FUNCTIONS
# ============================================================================

def print_registry_summary():
    """Print summary of registered tools (for debugging)."""
    print("\n" + "=" * 80)
    print("AIKA TOOL REGISTRY SUMMARY")
    print("=" * 80)

    categories: Dict[str, list[str]] = {}
    for name, config in _TOOL_REGISTRY.items():
        category = config["category"]
        if category not in categories:
            categories[category] = []
        categories[category].append(name)

    for category, tools in sorted(categories.items()):
        print(f"\n📦 {category.upper()} ({len(tools)} tools)")
        for tool_name in sorted(tools):
            print(f"  ✓ {tool_name}")

    print(f"\n📊 Total: {len(_TOOL_REGISTRY)} tools registered")
    print("=" * 80 + "\n")


def validate_registry():
    """
    Validate tool registry on startup.
    Checks for:
    - Duplicate tool names
    - Missing required fields
    - Invalid parameter schemas
    """
    issues = []

    for name, config in _TOOL_REGISTRY.items():
        required_fields = ["name", "description", "parameters", "handler"]
        for field in required_fields:
            if field not in config:
                issues.append(f"Tool '{name}' missing required field: {field}")

        params = config.get("parameters", {})
        if not isinstance(params, dict):
            issues.append(f"Tool '{name}' has invalid parameters (must be dict)")

        if "type" not in params:
            issues.append(f"Tool '{name}' parameters missing 'type' field")

    if issues:
        logger.warning(f"⚠️ Tool registry validation found {len(issues)} issues:")
        for issue in issues:
            logger.warning(f"  - {issue}")
    else:
        logger.info(f"✅ Tool registry validated: {len(_TOOL_REGISTRY)} tools OK")

    return len(issues) == 0
