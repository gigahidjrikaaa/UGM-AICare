"""Tool call extraction, timeout-guarded execution, and manual invocation."""
from __future__ import annotations

import asyncio
import logging
from typing import Any, Dict, List, Optional

from sqlalchemy.ext.asyncio import AsyncSession

try:
    from langchain_core.callbacks.manager import adispatch_custom_event
except ImportError:
    async def adispatch_custom_event(*args, **kwargs):
        pass

from app.agents.aika.tools import execute_tool_call
from app.agents.execution_tracker import execution_tracker
from app.database import AsyncSessionLocal

from .tool_selection import DEFAULT_TOOL_TIMEOUT

logger = logging.getLogger(__name__)


async def _execute_one_tool_call(
    tool_name: str,
    tool_args: Dict[str, Any],
    *,
    db: AsyncSession,
    user_id: int,
    user_role: Optional[str],
    use_isolated_session: bool,
) -> Dict[str, Any]:
    local_db: AsyncSession | None = None
    execution_db: AsyncSession = db
    try:
        if use_isolated_session:
            local_db = AsyncSessionLocal()
            execution_db = local_db

        result = await asyncio.wait_for(
            execute_tool_call(
                tool_name=tool_name,
                args=tool_args,
                db=execution_db,
                user_id=str(user_id),
                requester_role=user_role,
            ),
            timeout=DEFAULT_TOOL_TIMEOUT,
        )
        return {
            "tool_name": tool_name,
            "arguments": tool_args,
            "result": result,
            "success": not (isinstance(result, dict) and bool(result.get("error"))),
        }
    except asyncio.TimeoutError:
        logger.error(
            "Tool execution timed out: %s (timeout=%ss)",
            tool_name,
            DEFAULT_TOOL_TIMEOUT,
        )
        return {
            "tool_name": tool_name,
            "arguments": tool_args,
            "result": {"status": "failed", "success": False, "error": "Tool execution timed out"},
            "success": False,
        }
    except Exception as tool_error:
        logger.error(f"Error executing tool {tool_name}: {tool_error}", exc_info=True)
        return {
            "tool_name": tool_name,
            "arguments": tool_args,
            "result": {"status": "failed", "success": False, "error": str(tool_error)},
            "success": False,
        }
    finally:
        if local_db is not None:
            await local_db.close()


async def _check_and_execute_tool_calls(
    response: Any,
    db: AsyncSession,
    user_id: int,
    execution_id: Optional[str] = None,
    previous_tool_calls: Optional[List[Dict[str, Any]]] = None,
    user_role: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Check if response contains tool calls and execute them.

    Parses Gemini's function_call objects from the response and executes them.
    """
    tool_results: List[Dict[str, Any]] = []

    try:
        if not hasattr(response, "candidates") or not response.candidates:
            return tool_results

        candidate = response.candidates[0]
        if not hasattr(candidate, "content") or not candidate.content:
            return tool_results

        content = candidate.content
        if not hasattr(content, "parts") or not content.parts:
            return tool_results

        initial_text = ""
        for part in content.parts:
            if hasattr(part, "text") and part.text:
                initial_text += part.text

        if initial_text:
            await adispatch_custom_event("partial_response", {"text": initial_text})

        pending_calls: List[tuple[str, Dict[str, Any]]] = []
        for part in content.parts:
            if not (hasattr(part, "function_call") and part.function_call):
                continue
            function_call = part.function_call
            tool_name = function_call.name

            tool_args: Dict[str, Any] = {}
            if hasattr(function_call, "args") and function_call.args:
                tool_args = dict(function_call.args)

            logger.info(f"Executing tool call: {tool_name} with args: {tool_args}")
            pending_calls.append((tool_name, tool_args))

            if execution_id:
                retry_count = 0
                if previous_tool_calls:
                    retry_count = sum(1 for tc in previous_tool_calls if tc["tool_name"] == tool_name)
                execution_tracker.start_node(
                    execution_id,
                    f"tool::{tool_name}",
                    "tool_executor",
                    input_data=tool_args,
                    node_type="tool",
                    retry_count=retry_count,
                )

        if not pending_calls:
            return tool_results

        can_parallelize = all(name.startswith("get_") for name, _ in pending_calls) and len(pending_calls) > 1

        if can_parallelize:
            logger.info("⚡ Executing %d read-only tool calls in parallel", len(pending_calls))
            executed = await asyncio.gather(
                *[
                    _execute_one_tool_call(
                        name,
                        args,
                        db=db,
                        user_id=user_id,
                        user_role=user_role,
                        use_isolated_session=True,
                    )
                    for name, args in pending_calls
                ],
                return_exceptions=False,
            )
        else:
            executed = []
            for name, args in pending_calls:
                executed.append(
                    await _execute_one_tool_call(
                        name,
                        args,
                        db=db,
                        user_id=user_id,
                        user_role=user_role,
                        use_isolated_session=False,
                    )
                )

        for item in executed:
            tool_results.append({
                "tool_name": item["tool_name"],
                "arguments": item["arguments"],
                "result": item["result"],
            })

            if execution_id:
                if item["success"]:
                    execution_tracker.complete_node(
                        execution_id,
                        f"tool::{item['tool_name']}",
                        output_data={"result": str(item["result"])[:500]},
                    )
                else:
                    error_message = "Tool execution failed"
                    if isinstance(item.get("result"), dict):
                        error_message = str(item["result"].get("error") or error_message)
                    execution_tracker.fail_node(
                        execution_id,
                        f"tool::{item['tool_name']}",
                        error_message,
                    )

            if item["success"]:
                logger.info("✓ Tool %s executed successfully", item["tool_name"])
            else:
                logger.warning("⚠️ Tool %s returned error result", item["tool_name"])

    except Exception as e:
        logger.error(f"Error parsing function calls from response: {e}", exc_info=True)

    return tool_results


async def execute_manual_tool_call(
    tool_name: str,
    tool_args: Dict[str, Any],
    db: AsyncSession,
    user_id: int,
) -> Dict[str, Any]:
    """Execute a tool call manually (for testing or explicit invocation)."""
    logger.info(f"Manual tool execution: {tool_name} for user {user_id}")

    try:
        result = await asyncio.wait_for(
            execute_tool_call(
                tool_name=tool_name,
                args=tool_args,
                db=db,
                user_id=str(user_id),
            ),
            timeout=DEFAULT_TOOL_TIMEOUT,
        )

        logger.info(f"✓ Manual tool execution completed: {tool_name}")
        return result

    except asyncio.TimeoutError:
        logger.error(
            "Manual tool execution timed out: %s (timeout=%ss)",
            tool_name,
            DEFAULT_TOOL_TIMEOUT,
        )
        return {
            "success": False,
            "error": "Tool execution timed out",
        }
    except Exception as e:
        logger.error(f"Error in manual tool execution: {e}", exc_info=True)
        return {
            "success": False,
            "error": str(e),
        }
