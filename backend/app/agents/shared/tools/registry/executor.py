"""Tool execution entrypoint with validation, rollback, and response normalization."""
from __future__ import annotations

import logging
from typing import Any, Dict, Optional

from .schema import _resolve_tool_name, _validate_tool_args
from .store import get_tool

logger = logging.getLogger(__name__)


async def execute_tool(
    tool_name: str,
    args: Dict[str, Any],
    db: Any = None,
    user_id: Optional[int] = None,
    **context,
) -> Dict[str, Any]:
    """
    Execute a registered tool by name.

    Args:
        tool_name: Name of the tool to execute
        args: Arguments to pass to the tool
        db: Database session (if tool requires_db)
        user_id: User ID (if tool requires_user_id)
        **context: Additional context to pass to tool

    Returns:
        Dict with execution result
    """
    resolved_name = _resolve_tool_name(tool_name)
    tool = get_tool(resolved_name)

    if not tool:
        logger.error(f"❌ Tool not found: {tool_name}")
        return {
            "status": "failed",
            "error": f"Unknown tool: {tool_name}",
        }

    if resolved_name != tool_name:
        logger.info("🔁 Resolved tool alias '%s' -> '%s'", tool_name, resolved_name)

    if tool["requires_db"] and db is None:
        return {
            "status": "failed",
            "error": f"Tool {tool_name} requires database session",
        }

    if tool["requires_user_id"] and user_id is None:
        return {
            "status": "failed",
            "error": f"Tool {tool_name} requires user_id",
        }

    schema = tool.get("parameters") or {}
    validation_errors = _validate_tool_args(schema, args)
    if validation_errors:
        return {
            "status": "failed",
            "error": "Invalid tool arguments",
            "details": validation_errors,
        }

    func_kwargs = args.copy()

    if tool["requires_db"]:
        func_kwargs["db"] = db

    if tool["requires_user_id"]:
        func_kwargs["user_id"] = user_id

    func_kwargs.update(context)

    try:
        logger.info(f"🔧 Executing tool: {resolved_name}")
        handler = tool["handler"]
        result = await handler(**func_kwargs)

        if isinstance(result, dict):
            has_error = bool(result.get("error"))
            if has_error:
                if db is not None and hasattr(db, "rollback"):
                    try:
                        await db.rollback()
                    except Exception:
                        pass
                normalized_result = dict(result)
                normalized_result.setdefault("status", "failed")
                normalized_result.setdefault("success", False)
                normalized_result.setdefault("tool_name", resolved_name)
                logger.warning("⚠️ Tool returned logical failure: %s", resolved_name)
                return normalized_result

            normalized_result = dict(result)
            normalized_result.setdefault("status", "completed")
            normalized_result.setdefault("success", True)
            normalized_result.setdefault("tool_name", resolved_name)
            logger.info(f"✅ Tool executed successfully: {resolved_name}")
            return normalized_result

        logger.info(f"✅ Tool executed successfully: {resolved_name}")
        return {
            "status": "completed",
            "success": True,
            "tool_name": resolved_name,
            "data": result,
        }

    except Exception as e:
        if db is not None and hasattr(db, "rollback"):
            try:
                await db.rollback()
            except Exception:
                pass
        logger.error(f"❌ Tool execution failed: {resolved_name} - {e}", exc_info=True)
        return {
            "status": "failed",
            "success": False,
            "error": str(e),
            "tool_name": resolved_name,
        }
