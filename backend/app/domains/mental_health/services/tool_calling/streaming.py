"""Streaming response handler when tools are enabled."""
from __future__ import annotations

import logging
import sys
from typing import Any, Dict, List, Optional, cast

from google.genai import types
from sqlalchemy.ext.asyncio import AsyncSession

try:
    from langchain_core.callbacks.manager import adispatch_custom_event
except ImportError:
    async def adispatch_custom_event(*args, **kwargs):
        pass

from app.core import llm
from app.domains.mental_health.schemas.chat import ChatRequest

from .executor import _check_and_execute_tool_calls
from .tool_selection import StreamCallback

logger = logging.getLogger(__name__)


def _build_streaming_followup_contents(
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

    function_response_parts = []
    for result in tool_results:
        function_response_parts.append(
            types.Part.from_function_response(
                name=result["tool_name"],
                response=result["result"],
            )
        )
        logger.info(f"✓ Tool {result['tool_name']} executed in streaming mode")

    if function_response_parts:
        contents.append(types.Content(role="user", parts=function_response_parts))

    return contents


async def _generate_streaming_with_tools(
    conversation_history: List[Dict[str, str]],
    system_prompt: Optional[str],
    request: ChatRequest,
    model_name: str,
    tools: List[Any],
    db: AsyncSession,
    user_id: int,
    stream_callback: StreamCallback,
    execution_id: Optional[str] = None,
    user_role: Optional[str] = None,
) -> str:
    """Generate streaming response with tool calling support."""
    pkg = sys.modules.get(__package__)
    check_and_exec = getattr(pkg, "_check_and_execute_tool_calls", _check_and_execute_tool_calls)

    try:
        response_obj = await llm.generate_gemini_response_with_fallback(
            history=conversation_history,
            model=model_name,
            max_tokens=request.max_tokens,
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
            user_role=user_role,
        )

        if tool_results:
            if hasattr(response_obj_any, "candidates") and response_obj_any.candidates:
                candidate = response_obj_any.candidates[0]
                if hasattr(candidate, "content") and candidate.content:
                    initial_text = ""
                    for part in candidate.content.parts:
                        if hasattr(part, "text") and part.text:
                            initial_text += part.text

                    if initial_text:
                        await adispatch_custom_event(
                            "partial_response",
                            {"text": initial_text},
                        )
                        if stream_callback:
                            await stream_callback(initial_text + "\n\n")

            tool_names = [result["tool_name"] for result in tool_results]
            await adispatch_custom_event(
                "tool_use",
                {"tools": tool_names},
            )

            tool_indicator_msg = f"🔧 _Menggunakan: {', '.join(tool_names)}_\n\n"
            if stream_callback:
                await stream_callback(tool_indicator_msg)

            contents = _build_streaming_followup_contents(
                conversation_history,
                response_obj_any,
                tool_results,
            )

            final_response_obj = await llm.generate_gemini_content_with_fallback(
                contents=contents,
                model=model_name,
                config=types.GenerateContentConfig(
                    temperature=request.temperature,
                    max_output_tokens=request.max_tokens,
                    system_instruction=system_prompt if system_prompt else None,
                ),
                allow_retry_sleep=False,
                return_full_response=True,
            )
            final_response_obj_any = cast(Any, final_response_obj)
            final_response = final_response_obj_any.text

            full_text = tool_indicator_msg
            for char in final_response:
                full_text += char
                await stream_callback(char)

            return full_text

        try:
            response_text = response_obj_any.text  # type: ignore[attr-defined]
        except (ValueError, AttributeError):
            response_text = "I've processed your request."

        full_text = ""
        for char in response_text:
            full_text += char
            await stream_callback(char)

        return full_text

    except Exception as e:
        logger.error(f"Error in streaming with tools: {e}", exc_info=True)
        error_chunk = f"\n\n[Error: {str(e)}]"
        try:
            await stream_callback(error_chunk)
        except Exception:
            pass
        return error_chunk
