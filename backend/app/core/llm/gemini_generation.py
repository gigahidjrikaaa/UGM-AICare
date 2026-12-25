"""Gemini non-streaming generation and fallback orchestration."""
from __future__ import annotations

import asyncio
import logging
from typing import Any, Dict, List, Optional, cast

from google.genai import types

from app.core import llm_request_tracking
from app.core.gemini_key_tracker import gemini_tracker
from app.core.langfuse_config import trace_llm_call
from app.core.llm.config import (
    DEFAULT_GEMINI_MODEL,
    GEMINI_API_KEYS,
    GEMINI_FALLBACK_CHAIN,
    GeminiResourceExhaustedError,
    pkg_attr,
)
from app.core.llm.gemini_client import (
    _current_gemini_key_fingerprint,
    _extract_error_code,
    _is_invalid_model_error,
    _is_model_open,
    _is_resource_exhausted_error,
    _mark_gemini_key_cooldown,
    _parse_retry_after_s,
    _record_model_failure,
    _record_model_success,
    get_gemini_client,
)
from app.core.llm.gemini_schemas import (
    _convert_history_to_contents,
    _normalize_tools_for_generate_config,
    default_safety_settings,
)
from app.core.llm_gemini_fallback_policy import should_fallback_on_error
from app.core.llm_gemini_fallback_runner import run_gemini_fallback_chain

logger = logging.getLogger(__name__)


@trace_llm_call("gemini-genai-sdk")
async def generate_gemini_response(
    history: List[Dict[str, str]],
    model: str = DEFAULT_GEMINI_MODEL,
    max_tokens: int = 2048,
    temperature: float = 0.7,
    system_prompt: Optional[str] = None,
    tools: Optional[List[Any]] = None,
    return_full_response: bool = False,
    json_mode: bool = False,
    json_schema: Optional[Dict[str, Any]] = None,
) -> str | Any:
    """Generates a response using the Google Gemini API with new google-genai SDK."""
    try:
        call_index = llm_request_tracking.increment_request(model=model)
        client = await pkg_attr("get_gemini_client", get_gemini_client)()
        logger.info(
            f"Sending request to Gemini API (Model: {model}, Tools: {bool(tools)}, JSON: {json_mode}, Schema: {bool(json_schema)})",
            extra={
                "user_id": llm_request_tracking.get_user_id(),
                "session_id": llm_request_tracking.get_session_id(),
                "prompt_id": llm_request_tracking.get_prompt_id(),
                "llm_call_index": call_index,
                "llm_model": model,
                "llm_phase": "generate_gemini_response",
                "llm_has_tools": bool(tools),
            },
        )
        if system_prompt:
            logger.info("🤖 System prompt applied (length: %d chars)", len(system_prompt))

        if not history or history[-1]["role"] != "user":
            return "Error: Conversation history must end with a user message."

        contents = _convert_history_to_contents(history)
        config = types.GenerateContentConfig(
            temperature=temperature,
            max_output_tokens=max_tokens,
        )

        if json_mode:
            config.response_mime_type = "application/json"
            if json_schema is not None:
                config.response_schema = cast(Any, json_schema)

        if system_prompt:
            config.system_instruction = system_prompt

        normalized_tools = _normalize_tools_for_generate_config(tools)
        if normalized_tools:
            config.tools = normalized_tools
            logger.debug(f"Enabled {len(normalized_tools)} tool(s) for this request")

        config.safety_settings = default_safety_settings()

        loop = asyncio.get_running_loop()
        response = await loop.run_in_executor(
            None,
            lambda: client.models.generate_content(
                model=model,
                contents=cast(Any, contents),
                config=config,
            ),
        )

        if return_full_response:
            return response

        try:
            if hasattr(response, "text") and response.text:
                return response.text.strip()

            logger.warning("Gemini response text is missing or empty.")
            if hasattr(response, "prompt_feedback") and response.prompt_feedback:
                if hasattr(response.prompt_feedback, "block_reason") and response.prompt_feedback.block_reason:
                    reason = str(response.prompt_feedback.block_reason)
                    logger.warning(f"Gemini request blocked. Reason: {reason}")
                    return f"Error: Request blocked by safety filters ({reason}). Please rephrase your prompt."

            if response.candidates and len(response.candidates) > 0:
                candidate = response.candidates[0]
                if hasattr(candidate, "finish_reason") and candidate.finish_reason:
                    reason = str(candidate.finish_reason)
                    if reason != "STOP":
                        logger.warning(f"Gemini generation stopped unexpectedly. Reason: {reason}")
                        return f"Error: Generation stopped ({reason})."

            return "Error: Received an empty or invalid response from Gemini."
        except (ValueError, AttributeError) as e:
            if response.candidates and len(response.candidates) > 0:
                candidate = response.candidates[0]
                if candidate.content and candidate.content.parts:
                    for part in candidate.content.parts:
                        if hasattr(part, "function_call") and part.function_call:
                            if return_full_response:
                                return response
                            logger.error("Function call received but return_full_response=False")
                            return "Error: Function calling is not properly configured."

            logger.warning(f"Gemini response might be blocked or empty: {e}")
            if hasattr(response, "prompt_feedback") and response.prompt_feedback:
                if hasattr(response.prompt_feedback, "block_reason") and response.prompt_feedback.block_reason:
                    reason = str(response.prompt_feedback.block_reason)
                    logger.warning(f"Gemini request blocked. Reason: {reason}")
                    return f"Error: Request blocked by safety filters ({reason}). Please rephrase your prompt."

            if response.candidates and len(response.candidates) > 0:
                candidate = response.candidates[0]
                if hasattr(candidate, "finish_reason") and candidate.finish_reason:
                    reason = str(candidate.finish_reason)
                    if reason != "STOP":
                        logger.warning(f"Gemini generation stopped unexpectedly. Reason: {reason}")
                        return f"Error: Generation stopped ({reason})."

            logger.warning("Gemini returned empty or invalid response.")
            return "Error: Received an empty or invalid response from Gemini."
    except ValueError as e:
        logger.error(f"ValueError calling Gemini API: {e}")
        return f"Error: Invalid configuration or request. {e}"
    except Exception as e:
        try:
            from google.genai.errors import ClientError, ServerError
            is_provider_error = isinstance(e, (ClientError, ServerError))
        except Exception:
            is_provider_error = False

        error_code = _extract_error_code(e)
        error_msg = str(e)
        if is_provider_error and _is_resource_exhausted_error(error_code, error_msg):
            logger.warning(
                "Gemini quota/throttle event detected (code=%s): %s",
                error_code,
                error_msg[:300],
            )
            raise

        if is_provider_error:
            logger.warning("Gemini provider error (code=%s): %s", error_code, error_msg[:300])
            raise

        logger.error(f"Error calling Gemini API: {e}", exc_info=True)
        raise


@trace_llm_call("gemini-genai-sdk-content")
async def generate_gemini_content(
    *,
    contents: List[types.Content],
    model: str,
    config: types.GenerateContentConfig,
    return_full_response: bool = False,
) -> str | Any:
    """Generate a response using pre-built Content objects (tool-calling loop)."""
    try:
        call_index = llm_request_tracking.increment_request(model=model)
        client = await pkg_attr("get_gemini_client", get_gemini_client)()
        loop = asyncio.get_running_loop()

        logger.info(
            "Sending request to Gemini API (contents mode)",
            extra={
                "user_id": llm_request_tracking.get_user_id(),
                "session_id": llm_request_tracking.get_session_id(),
                "prompt_id": llm_request_tracking.get_prompt_id(),
                "llm_call_index": call_index,
                "llm_model": model,
                "llm_phase": "generate_gemini_content",
                "llm_has_tools": bool(getattr(config, "tools", None)),
            },
        )

        response = await loop.run_in_executor(
            None,
            lambda: client.models.generate_content(
                model=model,
                contents=cast(Any, contents),
                config=config,
            ),
        )

        if return_full_response:
            return response

        if hasattr(response, "text") and response.text:
            return response.text.strip()

        return "Error: Received an empty or invalid response from Gemini."
    except Exception as e:
        try:
            from google.genai.errors import ClientError, ServerError
            is_provider_error = isinstance(e, (ClientError, ServerError))
        except Exception:
            is_provider_error = False

        error_code = _extract_error_code(e)
        error_msg = str(e)
        if is_provider_error and _is_resource_exhausted_error(error_code, error_msg):
            logger.warning(
                "Gemini quota/throttle event detected (contents mode, code=%s): %s",
                error_code,
                error_msg[:300],
            )
            raise

        if is_provider_error:
            logger.warning(
                "Gemini provider error in contents mode (code=%s): %s",
                error_code,
                error_msg[:300],
            )
            raise

        logger.error(f"Error calling Gemini API (contents): {e}", exc_info=True)
        raise


@trace_llm_call("gemini-fallback-chain-content")
async def generate_gemini_content_with_fallback(
    *,
    contents: List[types.Content],
    model: str = DEFAULT_GEMINI_MODEL,
    config: Optional[types.GenerateContentConfig] = None,
    return_full_response: bool = False,
    allow_retry_sleep: bool = True,
) -> str | Any:
    """Generate Gemini response with automatic fallback, using pre-built contents."""
    if config is None:
        config = types.GenerateContentConfig(max_output_tokens=2048, temperature=0.7)

    gen_content_fn = pkg_attr("generate_gemini_content", generate_gemini_content)
    get_client_fn = pkg_attr("get_gemini_client", get_gemini_client)
    tracker = pkg_attr("gemini_tracker", gemini_tracker)

    return await run_gemini_fallback_chain(
        model=model,
        fallback_chain=pkg_attr("GEMINI_FALLBACK_CHAIN", GEMINI_FALLBACK_CHAIN),
        key_count=len(pkg_attr("GEMINI_API_KEYS", GEMINI_API_KEYS)),
        allow_retry_sleep=allow_retry_sleep,
        contents_mode=True,
        call_model=lambda current_model: gen_content_fn(
            contents=contents,
            model=current_model,
            config=config,
            return_full_response=return_full_response,
        ),
        is_model_open=pkg_attr("_is_model_open", _is_model_open),
        record_model_success=pkg_attr("_record_model_success", _record_model_success),
        record_model_failure=pkg_attr("_record_model_failure", _record_model_failure),
        record_request=tracker.record_request,
        current_key_fingerprint=pkg_attr(
            "_current_gemini_key_fingerprint", _current_gemini_key_fingerprint
        ),
        parse_retry_after_s=_parse_retry_after_s,
        extract_error_code=_extract_error_code,
        is_invalid_model_error=_is_invalid_model_error,
        is_resource_exhausted_error=_is_resource_exhausted_error,
        should_fallback_on_error=should_fallback_on_error,
        mark_key_cooldown=pkg_attr("_mark_gemini_key_cooldown", _mark_gemini_key_cooldown),
        rotate_key=lambda: get_client_fn(force_rotate=True),
        exhausted_error_factory=GeminiResourceExhaustedError,
        logger=logger,
    )


@trace_llm_call("gemini-fallback-chain")
async def generate_gemini_response_with_fallback(
    history: List[Dict[str, str]],
    model: str = DEFAULT_GEMINI_MODEL,
    max_tokens: int = 2048,
    temperature: float = 0.7,
    system_prompt: Optional[str] = None,
    tools: Optional[List[Any]] = None,
    return_full_response: bool = False,
    json_mode: bool = False,
    json_schema: Optional[Dict[str, Any]] = None,
    allow_retry_sleep: bool = True,
) -> str | Any:
    """Generate Gemini response with automatic fallback to alternative models."""
    gen_resp_fn = pkg_attr("generate_gemini_response", generate_gemini_response)
    get_client_fn = pkg_attr("get_gemini_client", get_gemini_client)
    tracker = pkg_attr("gemini_tracker", gemini_tracker)

    return await run_gemini_fallback_chain(
        model=model,
        fallback_chain=pkg_attr("GEMINI_FALLBACK_CHAIN", GEMINI_FALLBACK_CHAIN),
        key_count=len(pkg_attr("GEMINI_API_KEYS", GEMINI_API_KEYS)),
        allow_retry_sleep=allow_retry_sleep,
        contents_mode=False,
        call_model=lambda current_model: gen_resp_fn(
            history=history,
            model=current_model,
            max_tokens=max_tokens,
            temperature=temperature,
            system_prompt=system_prompt,
            tools=tools,
            return_full_response=return_full_response,
            json_mode=json_mode,
            json_schema=json_schema,
        ),
        is_model_open=pkg_attr("_is_model_open", _is_model_open),
        record_model_success=pkg_attr("_record_model_success", _record_model_success),
        record_model_failure=pkg_attr("_record_model_failure", _record_model_failure),
        record_request=tracker.record_request,
        current_key_fingerprint=pkg_attr(
            "_current_gemini_key_fingerprint", _current_gemini_key_fingerprint
        ),
        parse_retry_after_s=_parse_retry_after_s,
        extract_error_code=_extract_error_code,
        is_invalid_model_error=_is_invalid_model_error,
        is_resource_exhausted_error=_is_resource_exhausted_error,
        should_fallback_on_error=should_fallback_on_error,
        mark_key_cooldown=pkg_attr("_mark_gemini_key_cooldown", _mark_gemini_key_cooldown),
        rotate_key=lambda: get_client_fn(force_rotate=True),
        exhausted_error_factory=GeminiResourceExhaustedError,
        logger=logger,
    )
