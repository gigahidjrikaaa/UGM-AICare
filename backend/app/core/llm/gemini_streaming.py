"""Gemini token streaming and idempotent fallback chain."""
from __future__ import annotations

import asyncio
import logging
from typing import Any, AsyncIterator, Dict, List, Optional, cast

from google.genai import types

from app.core import llm_request_tracking
from app.core.gemini_key_tracker import gemini_tracker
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
from app.core.llm.gemini_generation import generate_gemini_response
from app.core.llm.gemini_schemas import (
    _convert_history_to_contents,
    _normalize_tools_for_generate_config,
    default_safety_settings,
)
from app.core.llm_gemini_fallback_policy import should_fallback_on_error

logger = logging.getLogger(__name__)


async def stream_gemini_response(
    history: List[Dict[str, str]],
    model: str = DEFAULT_GEMINI_MODEL,
    max_tokens: int = 2048,
    temperature: float = 0.7,
    system_prompt: Optional[str] = None,
    tools: Optional[List[Any]] = None,
) -> AsyncIterator[str]:
    """Stream response chunks from the Gemini API with new google-genai SDK."""
    try:
        call_index = llm_request_tracking.increment_request(model=model)
        client = await pkg_attr("get_gemini_client", get_gemini_client)()

        logger.info(
            "Sending streaming request to Gemini API",
            extra={
                "user_id": llm_request_tracking.get_user_id(),
                "session_id": llm_request_tracking.get_session_id(),
                "prompt_id": llm_request_tracking.get_prompt_id(),
                "llm_call_index": call_index,
                "llm_model": model,
                "llm_phase": "stream_gemini_response",
                "llm_has_tools": bool(tools),
            },
        )

        if not history or history[-1]["role"] != "user":
            yield "Error: Conversation history must end with a user message."
            return

        contents = _convert_history_to_contents(history)
        config = types.GenerateContentConfig(
            temperature=temperature,
            max_output_tokens=max_tokens,
        )

        if system_prompt:
            config.system_instruction = system_prompt

        normalized_tools = _normalize_tools_for_generate_config(tools)
        if normalized_tools:
            config.tools = normalized_tools
            logger.debug(f"Enabled {len(normalized_tools)} tool(s) for streaming request")

        config.safety_settings = default_safety_settings()

        yielded = False
        aio_models = getattr(getattr(client, "aio", None), "models", None)
        async_stream_fn = getattr(aio_models, "generate_content_stream", None)

        if callable(async_stream_fn):
            stream = await async_stream_fn(
                model=model,
                contents=cast(Any, contents),
                config=config,
            )
            async for chunk in stream:
                try:
                    if hasattr(chunk, "text") and chunk.text:
                        yielded = True
                        yield chunk.text
                except (ValueError, AttributeError) as e:
                    logger.debug(f"Gemini stream chunk parse issue: {e}")
                    continue
        else:
            sync_stream = client.models.generate_content_stream(
                model=model,
                contents=cast(Any, contents),
                config=config,
            )
            for chunk in sync_stream:
                try:
                    if hasattr(chunk, "text") and chunk.text:
                        yielded = True
                        yield chunk.text
                except (ValueError, AttributeError) as e:
                    logger.debug(f"Gemini stream chunk parse issue: {e}")
                    continue

        if not yielded:
            logger.warning("No chunks yielded, falling back to non-streaming")
            fallback_fn = pkg_attr("generate_gemini_response", generate_gemini_response)
            fallback = await fallback_fn(
                history=history,
                model=model,
                max_tokens=max_tokens,
                temperature=temperature,
                system_prompt=system_prompt,
                tools=tools,
            )
            if fallback:
                yield fallback
    except GeminiResourceExhaustedError:
        raise
    except Exception as exc:
        try:
            from google.genai.errors import ClientError, ServerError
            is_provider_error = isinstance(exc, (ClientError, ServerError))
        except Exception:
            is_provider_error = False

        if is_provider_error:
            error_code = _extract_error_code(exc)
            error_msg = str(exc)
            if _is_resource_exhausted_error(int(error_code), error_msg):
                fp_fn = pkg_attr("_current_gemini_key_fingerprint", _current_gemini_key_fingerprint)
                key_idx, key_last4 = fp_fn()
                logger.debug(
                    "Gemini streaming quota exhausted: model=%s code=%s key_idx=%s key_last4=%s",
                    model,
                    error_code,
                    key_idx,
                    key_last4,
                )
            else:
                logger.warning(
                    "Gemini streaming provider error (model=%s, code=%s): %s",
                    model,
                    error_code,
                    error_msg[:300],
                )
            raise

        logger.error("Error streaming from Gemini API: %s", exc, exc_info=True)
        raise


async def stream_gemini_response_with_fallback(
    history: List[Dict[str, str]],
    model: str = DEFAULT_GEMINI_MODEL,
    max_tokens: int = 2048,
    temperature: float = 0.7,
    system_prompt: Optional[str] = None,
    tools: Optional[List[Any]] = None,
    allow_retry_sleep: bool = True,
) -> AsyncIterator[str]:
    """Stream Gemini response with automatic fallback across models/keys."""
    from google.genai.errors import ClientError, ServerError

    fallback_chain = pkg_attr("GEMINI_FALLBACK_CHAIN", GEMINI_FALLBACK_CHAIN)
    api_keys = pkg_attr("GEMINI_API_KEYS", GEMINI_API_KEYS)
    is_open_fn = pkg_attr("_is_model_open", _is_model_open)
    record_ok_fn = pkg_attr("_record_model_success", _record_model_success)
    record_fail_fn = pkg_attr("_record_model_failure", _record_model_failure)
    cooldown_fn = pkg_attr("_mark_gemini_key_cooldown", _mark_gemini_key_cooldown)
    stream_fn = pkg_attr("stream_gemini_response", stream_gemini_response)
    get_client_fn = pkg_attr("get_gemini_client", get_gemini_client)
    fp_fn = pkg_attr("_current_gemini_key_fingerprint", _current_gemini_key_fingerprint)
    tracker = pkg_attr("gemini_tracker", gemini_tracker)

    models_to_try = [model] + [m for m in fallback_chain if m != model]
    all_models_open = all(is_open_fn(candidate) for candidate in models_to_try)
    key_count = len(api_keys)

    last_error: Exception | None = None
    last_error_model: str | None = None
    last_error_key: tuple[int, str] | None = None
    last_error_retry_after_s: float | None = None

    for model_idx, current_model in enumerate(models_to_try):
        if is_open_fn(current_model) and not all_models_open:
            logger.warning(
                "⚡ Skipping streaming model %s — circuit breaker open. Trying next fallback.",
                current_model,
            )
            continue

        max_retries_per_model = max(3, key_count)

        for retry_attempt in range(max_retries_per_model):
            yielded_any = False
            try:
                logger.info(
                    "🔄 Attempting Gemini streaming request with model: %s (model_idx=%s, retry=%s)",
                    current_model,
                    model_idx,
                    retry_attempt,
                )

                async for chunk in stream_fn(
                    history=history,
                    model=current_model,
                    max_tokens=max_tokens,
                    temperature=temperature,
                    system_prompt=system_prompt,
                    tools=tools,
                ):
                    if chunk:
                        yielded_any = True
                        yield chunk

                key_idx, _ = fp_fn()
                await tracker.record_request(
                    key_index=key_idx,
                    model=current_model,
                    success=True,
                )
                record_ok_fn(current_model)

                if model_idx > 0 or retry_attempt > 0:
                    logger.warning(
                        "✅ Streaming fallback/retry successful! Used model: %s",
                        current_model,
                    )
                return
            except Exception as error:
                error_msg = str(error)
                error_code = _extract_error_code(error)
                key_idx_err, key_last4_err = fp_fn()
                is_rate_limited = _is_resource_exhausted_error(error_code, error_msg)

                record_fail_fn(current_model)
                await tracker.record_request(
                    key_index=key_idx_err,
                    model=current_model,
                    success=False,
                    is_rate_limited=is_rate_limited,
                    error_message=error_msg[:200],
                )

                if yielded_any:
                    logger.error(
                        "❌ Gemini streaming failed AFTER emitting chunks on model=%s; "
                        "refusing to replay to preserve output integrity: %s",
                        current_model,
                        error,
                    )
                    raise

                last_error = error
                last_error_model = current_model
                last_error_key = (key_idx_err, key_last4_err)
                last_error_retry_after_s = _parse_retry_after_s(error_msg)

                is_provider_error = isinstance(
                    error,
                    (ClientError, ServerError, GeminiResourceExhaustedError),
                )
                invalid_model = _is_invalid_model_error(error_code, error_msg)
                fallback_eligible = should_fallback_on_error(error_code, error_msg)

                if invalid_model:
                    logger.warning(
                        "⚠️ Streaming model %s not available (code=%s). Skipping to next fallback model...",
                        current_model,
                        error_code,
                    )
                    break

                if fallback_eligible or is_provider_error and is_rate_limited:
                    await cooldown_fn(last_error_retry_after_s)
                    logger.warning(
                        "Gemini streaming throttled/quota-limited: model=%s code=%s "
                        "key_idx=%s key_last4=%s retry=%s/%s",
                        current_model,
                        error_code,
                        key_idx_err,
                        key_last4_err,
                        retry_attempt,
                        max_retries_per_model,
                    )

                    if key_count > 1 and retry_attempt < key_count - 1:
                        logger.warning(
                            "🔑 Rotating Gemini API key and retrying streaming immediately..."
                        )
                        await get_client_fn(force_rotate=True)
                        continue

                    if (
                        allow_retry_sleep
                        and last_error_retry_after_s is not None
                        and retry_attempt < max_retries_per_model - 1
                    ):
                        delay_seconds = min(last_error_retry_after_s, 60.0)
                        logger.warning(
                            "⏳ Streaming rate limit hit. Sleeping for %.2fs before retrying same model...",
                            delay_seconds,
                        )
                        await asyncio.sleep(delay_seconds + 1.0)
                        continue

                    if model_idx < len(models_to_try) - 1:
                        logger.warning(
                            "⚠️ Streaming model %s unavailable (code=%s). Trying fallback model %s...",
                            current_model,
                            error_code,
                            models_to_try[model_idx + 1],
                        )
                    break

                logger.error(
                    "❌ Unexpected streaming error with model %s: %s",
                    current_model,
                    error,
                )
                raise

    logger.error("❌ All streaming fallback models exhausted. Last error: %s", last_error)

    if last_error is not None:
        if isinstance(last_error, GeminiResourceExhaustedError):
            raise last_error
        error_code = _extract_error_code(last_error)
        error_msg = str(last_error)
        if _is_resource_exhausted_error(int(error_code), error_msg):
            key_idx, key_last4 = last_error_key or fp_fn()
            raise GeminiResourceExhaustedError(
                model=last_error_model or model,
                api_key_index=key_idx,
                api_key_last4=key_last4,
                retry_after_s=last_error_retry_after_s,
                message=error_msg,
            ) from last_error
        raise last_error

    raise Exception("All Gemini models failed with unknown error")
