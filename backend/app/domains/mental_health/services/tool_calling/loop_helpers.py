"""Internal phase and loop helpers for generate_with_tools."""
from __future__ import annotations

import inspect
import logging
import sys
from typing import Any, Dict, List, Optional, Tuple, cast

from google.genai import types
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.aika.tools import get_aika_tools
from app.core import llm
from app.domains.mental_health.schemas.chat import ChatRequest

from .executor import _check_and_execute_tool_calls
from .tool_selection import StreamCallback, _select_tool_subset_from_message

logger = logging.getLogger(__name__)


def _resolve_model_config(request: ChatRequest) -> Tuple[str, bool, str]:
    """Resolve model name and whether Z.AI direct/OpenRouter routing applies."""
    model_name = request.model or "gemini_google"
    if model_name == "gemini_google":
        model_name = llm.select_gemini_model(
            intent=None,
            role=None,
            has_tools=True,
            preferred_model=None,
        )
    zai_openrouter_requested = llm.is_zai_model_name(model_name)
    zai_direct_requested = llm.is_zai_direct_model_name(model_name)
    zai_requested = zai_openrouter_requested or zai_direct_requested
    zai_provider = "zai_openrouter" if zai_openrouter_requested else "zai_direct"
    return model_name, zai_requested, zai_provider


async def _emit_via_callback(stream_callback: Optional[StreamCallback], text: str) -> None:
    if stream_callback and text:
        res = stream_callback(text)
        if inspect.isawaitable(res):
            await res


async def _generate_zai_response(
    conversation_history: List[Dict[str, str]],
    system_prompt: Optional[str],
    request: ChatRequest,
    model_name: str,
    zai_provider: str,
    stream_callback: Optional[StreamCallback],
) -> str:
    response = await llm.generate_response(
        history=conversation_history,
        model=zai_provider,
        max_tokens=request.max_tokens,
        temperature=request.temperature,
        system_prompt=system_prompt,
        preferred_gemini_model=model_name,
    )
    response_text = cast(str, response)
    await _emit_via_callback(stream_callback, response_text)
    return response_text


async def _generate_direct_no_tools(
    conversation_history: List[Dict[str, str]],
    system_prompt: Optional[str],
    request: ChatRequest,
    model_name: str,
    zai_requested: bool,
    zai_provider: str,
    stream_callback: Optional[StreamCallback],
) -> str:
    """Handle responses when tool calling is skipped by conservative intent gating."""
    if zai_requested:
        return await _generate_zai_response(
            conversation_history, system_prompt, request, model_name, zai_provider, stream_callback
        )

    if stream_callback is not None:
        chunks: List[str] = []
        try:
            async for chunk in llm.stream_gemini_response_with_fallback(
                history=conversation_history,
                model=model_name,
                max_tokens=request.max_tokens,
                temperature=request.temperature,
                system_prompt=system_prompt,
                tools=None,
                allow_retry_sleep=False,
            ):
                if not chunk:
                    continue
                res = stream_callback(chunk)
                if inspect.isawaitable(res):
                    await res
                chunks.append(chunk)
            return "".join(chunks)
        except Exception as stream_err:
            if len(chunks) == 0:
                logger.warning(
                    "Live token streaming failed before emitting chunks; "
                    "falling back to non-streaming generation: %s",
                    stream_err,
                )
                response = await llm.generate_gemini_response_with_fallback(
                    history=conversation_history,
                    model=model_name,
                    max_tokens=request.max_tokens,
                    temperature=request.temperature,
                    system_prompt=system_prompt,
                    tools=None,
                    allow_retry_sleep=False,
                    return_full_response=False,
                )
                response_text = cast(str, response)
                await _emit_via_callback(stream_callback, response_text)
                return response_text

            logger.warning(
                "Live token streaming interrupted after %d chunk(s); "
                "returning partial output without replay: %s",
                len(chunks),
                stream_err,
            )
            return "".join(chunks)

    response = await llm.generate_gemini_response_with_fallback(
        history=conversation_history,
        model=model_name,
        max_tokens=request.max_tokens,
        temperature=request.temperature,
        system_prompt=system_prompt,
        tools=None,
        allow_retry_sleep=False,
        return_full_response=False,
    )
    return cast(str, response)


def _prepare_tools_for_request(
    latest_message: str,
    user_role: Optional[str],
) -> List[Any]:
    pkg = sys.modules.get(__package__)
    select_subset = getattr(pkg, "_select_tool_subset_from_message", _select_tool_subset_from_message)
    tool_subset = select_subset(latest_message)
    tools = get_aika_tools(allowed_tool_names=tool_subset, user_role=user_role)
    tool_declaration_count = sum(len(getattr(tool, "function_declarations", []) or []) for tool in tools)
    if tool_subset is None:
        logger.info("Tool calling enabled with %d declaration(s) (full set)", tool_declaration_count)
    else:
        logger.info(
            "Tool calling enabled with %d declaration(s) (intent-filtered subset)",
            tool_declaration_count,
        )
    return tools


def _build_tool_followup_contents(
    conversation_history: List[Dict[str, str]],
    response_obj_any: Any,
    tool_results: List[Dict[str, Any]],
) -> List[types.Content]:
    contents = llm._convert_history_to_contents(conversation_history)

    if hasattr(response_obj_any, "candidates") and response_obj_any.candidates:
        candidate = response_obj_any.candidates[0]
        if hasattr(candidate, "content") and candidate.content and getattr(candidate.content, "parts", None):
            function_call_parts = [
                part
                for part in candidate.content.parts
                if hasattr(part, "function_call") and part.function_call
            ]
            if function_call_parts:
                contents.append(types.Content(role="model", parts=function_call_parts))

    function_response_parts = [
        types.Part.from_function_response(
            name=result["tool_name"],
            response=result["result"],
        )
        for result in tool_results
    ]
    if function_response_parts:
        contents.append(types.Content(role="user", parts=function_response_parts))

    return contents


def _extract_text_with_indicator(
    response_obj_any: Any,
    tool_calls_executed: List[Dict[str, Any]],
) -> str:
    try:
        response_text = response_obj_any.text  # type: ignore[attr-defined]
        if response_text is None:
            response_text = "I've processed your request."
    except (ValueError, AttributeError):
        response_text = "I've processed your request."

    if tool_calls_executed:
        tool_names = [tc["tool_name"] for tc in tool_calls_executed]
        tool_indicator = f"_🔧 Menggunakan: {', '.join(tool_names)}_\n\n"
        response_text = tool_indicator + response_text
    return response_text


async def _run_non_streaming_iteration(
    *,
    iteration: int,
    conversation_history: List[Dict[str, str]],
    system_prompt: Optional[str],
    request: ChatRequest,
    model_name: str,
    tools: List[Any],
    db: AsyncSession,
    user_id: int,
    execution_id: Optional[str],
    user_role: Optional[str],
    tool_calls_executed: List[Dict[str, Any]],
) -> Optional[str]:
    """Run one planning + execution + follow-up iteration.

    Returns final response text when complete, or None to continue iterating.
    """
    pkg = sys.modules.get(__package__)
    check_and_exec = getattr(pkg, "_check_and_execute_tool_calls", _check_and_execute_tool_calls)

    planning_max_tokens = max(128, min(int(request.max_tokens), 384))
    response_obj = await llm.generate_gemini_response_with_fallback(
        history=conversation_history,
        model=model_name,
        max_tokens=planning_max_tokens,
        temperature=request.temperature,
        system_prompt=system_prompt,
        tools=tools,
        allow_retry_sleep=False,
        return_full_response=True,
    )
    response_obj_any = cast(Any, response_obj)

    tool_results = await check_and_exec(
        response=response_obj_any,
        db=db,
        user_id=user_id,
        execution_id=execution_id,
        previous_tool_calls=tool_calls_executed,
        user_role=user_role,
    )

    if not tool_results:
        logger.info("No tool calls detected, returning final response")
        return _extract_text_with_indicator(response_obj_any, tool_calls_executed)

    tool_calls_executed.extend(tool_results)
    logger.info(
        f"✓ Executed {len(tool_results)} tool(s): {', '.join([r['tool_name'] for r in tool_results])}"
    )

    contents = _build_tool_followup_contents(conversation_history, response_obj_any, tool_results)
    conversation_history.append({"role": "assistant", "content": ""})

    logger.info(f"Sending tool results back to LLM (iteration {iteration})")
    normalized_tools = llm._normalize_tools_for_generate_config(tools)
    response_max_tokens = max(256, min(int(request.max_tokens), 1024))
    final_response_obj = await llm.generate_gemini_content_with_fallback(
        contents=contents,
        model=model_name,
        config=types.GenerateContentConfig(
            temperature=request.temperature,
            max_output_tokens=response_max_tokens,
            system_instruction=system_prompt if system_prompt else None,
            tools=normalized_tools,
        ),
        allow_retry_sleep=False,
        return_full_response=True,
    )
    followup_any = cast(Any, final_response_obj)

    new_tool_results = await check_and_exec(
        response=followup_any,
        db=db,
        user_id=user_id,
        execution_id=execution_id,
        previous_tool_calls=tool_calls_executed,
        user_role=user_role,
    )

    if new_tool_results:
        logger.info(f"🔄 Nested tool calls detected: {len(new_tool_results)}")
        return None

    return _extract_text_with_indicator(followup_any, tool_calls_executed)
