"""Main tool-calling loop coordinator (`generate_with_tools`)."""
from __future__ import annotations

import logging
import sys
from typing import Any, Dict, List, Optional
from uuid import uuid4

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.llm_request_tracking import get_prompt_id, prompt_context
from app.domains.mental_health.schemas.chat import ChatRequest

from .loop_helpers import (
    _generate_direct_no_tools,
    _generate_zai_response,
    _prepare_tools_for_request,
    _resolve_model_config,
    _run_non_streaming_iteration,
)
from .streaming import _generate_streaming_with_tools
from .tool_selection import (
    MAX_TOOL_ITERATIONS,
    StreamCallback,
    _latest_user_message,
    _should_use_tools,
)

logger = logging.getLogger(__name__)


async def generate_with_tools(
    history: List[Dict[str, str]],
    system_prompt: Optional[str],
    request: ChatRequest,
    db: AsyncSession,
    user_id: int,
    stream_callback: Optional[StreamCallback] = None,
    max_tool_iterations: int = MAX_TOOL_ITERATIONS,
    execution_id: Optional[str] = None,
    user_role: Optional[str] = None,
) -> tuple[str, List[Dict[str, Any]]]:
    """Generate response with tool calling support.

    Implements the tool calling loop where the LLM can request tool executions,
    receive the results, and use them to formulate better responses.
    """
    pkg = sys.modules.get(__package__)
    should_use = getattr(pkg, "_should_use_tools", _should_use_tools)
    stream_with_tools = getattr(pkg, "_generate_streaming_with_tools", _generate_streaming_with_tools)

    model_name, zai_requested, zai_provider = _resolve_model_config(request)
    conversation_history = list(history)
    tool_calls_executed: List[Dict[str, Any]] = []
    latest_message = _latest_user_message(conversation_history)

    if not should_use(latest_message, user_role):
        logger.info("Tool calling skipped: request does not require tools")
        response_text = await _generate_direct_no_tools(
            conversation_history=conversation_history,
            system_prompt=system_prompt,
            request=request,
            model_name=model_name,
            zai_requested=zai_requested,
            zai_provider=zai_provider,
            stream_callback=stream_callback,
        )
        return response_text, tool_calls_executed

    if zai_requested:
        logger.info(
            "Tool calling bypassed for model '%s': using direct Z.AI response path (%s).",
            model_name,
            zai_provider,
        )
        response_text = await _generate_zai_response(
            conversation_history, system_prompt, request, model_name, zai_provider, stream_callback
        )
        return response_text, tool_calls_executed

    tools = _prepare_tools_for_request(latest_message, user_role)

    local_prompt_cm = None
    if get_prompt_id() is None:
        local_prompt_cm = prompt_context(
            prompt_id=str(uuid4()),
            user_id=user_id,
            execution_id=execution_id,
        )
        local_prompt_cm.__enter__()

    iterations = 0
    try:
        while iterations < max_tool_iterations:
            iterations += 1
            logger.info(f"Tool calling iteration {iterations}/{max_tool_iterations}")

            try:
                if stream_callback:
                    response_text = await stream_with_tools(
                        conversation_history=conversation_history,
                        system_prompt=system_prompt,
                        request=request,
                        model_name=model_name,
                        tools=tools,
                        db=db,
                        user_id=user_id,
                        stream_callback=stream_callback,
                        execution_id=execution_id,
                        user_role=user_role,
                    )
                    logger.info("Streaming response completed")
                    return response_text, tool_calls_executed

                final_text = await _run_non_streaming_iteration(
                    iteration=iterations,
                    conversation_history=conversation_history,
                    system_prompt=system_prompt,
                    request=request,
                    model_name=model_name,
                    tools=tools,
                    db=db,
                    user_id=user_id,
                    execution_id=execution_id,
                    user_role=user_role,
                    tool_calls_executed=tool_calls_executed,
                )
                if final_text is not None:
                    return final_text, tool_calls_executed

            except Exception as e:
                logger.error(f"Error in tool calling iteration {iterations}: {e}", exc_info=True)
                if iterations == 1:
                    raise
                error_msg = f"Tool calling encountered an error: {str(e)}"
                return error_msg, tool_calls_executed

        logger.warning(f"Reached max tool calling iterations ({max_tool_iterations})")
        final_msg = (
            "I've gathered information but need to stop here. "
            "The information I found might help answer your question."
        )
        return final_msg, tool_calls_executed
    finally:
        if local_prompt_cm is not None:
            local_prompt_cm.__exit__(None, None, None)
