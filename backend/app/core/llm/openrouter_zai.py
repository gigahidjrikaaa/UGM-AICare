"""OpenRouter Z.AI, direct Z.AI Coding, local Gemma, and unified dispatch."""
from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional

import httpx

from app.core.langfuse_config import trace_llm_call
from app.core.llm.config import (
    DEFAULT_GEMINI_MODEL,
    DEFAULT_GEMMA_LOCAL_MODEL,
    GEMINI_AUTO_MODEL_ALIAS,
    OPENROUTER_API_KEY,
    OPENROUTER_BASE_URL,
    OPENROUTER_TIMEOUT_S,
    OPENROUTER_ZAI_MODEL,
    ZAI_ACCEPT_LANGUAGE,
    ZAI_API_KEY,
    ZAI_BASE_URL,
    ZAI_DIRECT_MODEL,
    ZAI_TIMEOUT_S,
    pkg_attr,
)
from app.core.llm.gemini_generation import generate_gemini_response_with_fallback
from app.core.llm.models import (
    _resolve_zai_direct_model_name,
    _resolve_zai_model_name,
    get_active_chat_model,
    is_zai_direct_model_name,
    is_zai_model_name,
)
from app.core.llm_dispatch import classify_dispatch_target, resolve_dispatch_request
from app.core.zai_chat_completion import request_chat_completion

logger = logging.getLogger(__name__)


@trace_llm_call("openrouter-zai")
async def generate_openrouter_response(
    history: List[Dict[str, str]],
    model: str = OPENROUTER_ZAI_MODEL,
    max_tokens: int = 2048,
    temperature: float = 0.7,
    system_prompt: Optional[str] = None,
    json_mode: bool = False,
    json_schema: Optional[Dict[str, Any]] = None,
) -> str:
    """Generate a response via OpenRouter (Z.AI model family)."""
    api_key = pkg_attr("OPENROUTER_API_KEY", OPENROUTER_API_KEY)
    if not api_key:
        return "Error: OPENROUTER_API_KEY is not configured."

    resolved_model = _resolve_zai_model_name(model)
    base_url = pkg_attr("OPENROUTER_BASE_URL", OPENROUTER_BASE_URL).rstrip("/")
    endpoint = f"{base_url}/chat/completions"
    return await request_chat_completion(
        endpoint=endpoint,
        api_key=api_key,
        timeout_s=pkg_attr("OPENROUTER_TIMEOUT_S", OPENROUTER_TIMEOUT_S),
        model=resolved_model,
        history=history,
        max_tokens=max_tokens,
        temperature=temperature,
        system_prompt=system_prompt,
        json_mode=json_mode,
        empty_response_error="Received empty response from Z.AI model.",
        request_failed_prefix="OpenRouter request failed",
        connection_failed_prefix="Failed to connect to OpenRouter",
        rate_limit_prefix="OpenRouter rate limit",
        unexpected_failed_prefix="Z.AI request failed",
        json_schema=json_schema,
    )


@trace_llm_call("zai-direct-coding")
async def generate_zai_direct_response(
    history: List[Dict[str, str]],
    model: str = ZAI_DIRECT_MODEL,
    max_tokens: int = 2048,
    temperature: float = 0.7,
    system_prompt: Optional[str] = None,
    json_mode: bool = False,
    json_schema: Optional[Dict[str, Any]] = None,
) -> str:
    """Generate a response via direct Z.AI Coding endpoint."""
    api_key = pkg_attr("ZAI_API_KEY", ZAI_API_KEY)
    if not api_key:
        return "Error: ZAI_API_KEY is not configured."

    resolved_model = _resolve_zai_direct_model_name(model)
    base_url = pkg_attr("ZAI_BASE_URL", ZAI_BASE_URL).rstrip("/")
    endpoint = f"{base_url}/chat/completions"
    return await request_chat_completion(
        endpoint=endpoint,
        api_key=api_key,
        timeout_s=pkg_attr("ZAI_TIMEOUT_S", ZAI_TIMEOUT_S),
        model=resolved_model,
        history=history,
        max_tokens=max_tokens,
        temperature=temperature,
        system_prompt=system_prompt,
        json_mode=json_mode,
        empty_response_error="Received empty response from Z.AI direct endpoint.",
        request_failed_prefix="Z.AI direct endpoint request failed",
        connection_failed_prefix="Failed to connect to Z.AI direct endpoint",
        rate_limit_prefix="Z.AI direct endpoint rate limit",
        unexpected_failed_prefix="Z.AI direct request failed",
        accept_language=pkg_attr("ZAI_ACCEPT_LANGUAGE", ZAI_ACCEPT_LANGUAGE),
    )


async def generate_gemma_local_response(
    history: List[Dict[str, str]],
    model: str = DEFAULT_GEMMA_LOCAL_MODEL,
    max_tokens: int = 2048,
    temperature: float = 0.7,
    system_prompt: Optional[str] = None,
) -> str:
    """Generates a response using the self-hosted Gemma 3 API."""
    gemma_api_url = "http://gemma_service:6666/v1/generate"

    prompt_lines = []
    if system_prompt:
        prompt_lines.append(f"<|system|>\n{system_prompt}")
    for msg in history:
        role = msg.get("role")
        content = msg.get("content")
        if role == "user":
            prompt_lines.append(f"<|user|>\n{content}")
        elif role == "assistant":
            prompt_lines.append(f"<|assistant|>\n{content}")

    full_prompt = "\n".join(prompt_lines)
    data = {
        "prompt": full_prompt,
        "max_tokens": max_tokens,
        "temperature": temperature,
    }

    async with httpx.AsyncClient(timeout=120.0) as client:
        try:
            logger.info(f"Sending request to local Gemma API (Model: {model})")
            response = await client.post(gemma_api_url, json=data)
            response.raise_for_status()
            result = response.json()

            if "generated_text" in result:
                logger.info("Received response from local Gemma API.")
                return result["generated_text"].strip()

            logger.warning(f"Unexpected response structure from local Gemma API: {result}")
            return "Error: Could not parse response from local Gemma API."
        except httpx.RequestError as e:
            logger.error(f"HTTP error calling local Gemma API: {e}")
            return "Error: Failed to connect to local Gemma API. Ensure the 'gemma_service' container is running and healthy."
        except httpx.HTTPStatusError as e:
            logger.error(
                f"Local Gemma API returned error status {e.response.status_code}: {e.response.text}"
            )
            return f"Error: Local Gemma API failed ({e.response.status_code}). Please check its logs."
        except Exception as e:
            logger.error(
                f"An unexpected error occurred with local Gemma API: {e}",
                exc_info=True,
            )
            return f"Error: An unexpected error occurred. {e}"


async def generate_response(
    history: List[Dict[str, str]],
    model: Optional[str] = None,
    max_tokens: int = 2048,
    temperature: float = 0.7,
    system_prompt: Optional[str] = None,
    preferred_gemini_model: Optional[str] = None,
    json_mode: bool = False,
    json_schema: Optional[Dict[str, Any]] = None,
) -> str:
    """Generate a response using the specified LLM provider with automatic fallback."""
    active_model_fn = pkg_attr("get_active_chat_model", get_active_chat_model)
    is_zai_direct_fn = pkg_attr("is_zai_direct_model_name", is_zai_direct_model_name)
    is_zai_fn = pkg_attr("is_zai_model_name", is_zai_model_name)

    resolved_request = resolve_dispatch_request(
        model=model,
        preferred_model=preferred_gemini_model,
        active_model=active_model_fn(),
        gemini_auto_alias=pkg_attr("GEMINI_AUTO_MODEL_ALIAS", GEMINI_AUTO_MODEL_ALIAS),
        is_zai_direct=is_zai_direct_fn,
        is_zai_openrouter=is_zai_fn,
    )
    model = resolved_request.model
    effective_preferred_model = resolved_request.effective_preferred_model

    logger.info(
        "Generating response using model: %s, preferred model: %s",
        model,
        effective_preferred_model,
    )

    if not history or history[-1].get("role") != "user":
        logger.error("Invalid history: Must not be empty and end with a 'user' message.")
        return "Error: Invalid conversation history provided."

    if model == "gemma_local":
        gemma_model = model if model else DEFAULT_GEMMA_LOCAL_MODEL
        logger.info(f"Direct request: Using gemma_local (Model: {gemma_model})")
        gemma_fn = pkg_attr("generate_gemma_local_response", generate_gemma_local_response)
        return await gemma_fn(
            history=history,
            model=gemma_model,
            max_tokens=max_tokens,
            temperature=temperature,
            system_prompt=system_prompt,
        )

    is_zai_direct_requested, is_zai_openrouter_requested = classify_dispatch_target(
        model=model,
        preferred_model=effective_preferred_model,
        is_zai_direct=is_zai_direct_fn,
        is_zai_openrouter=is_zai_fn,
    )
    requested_model = (effective_preferred_model or "").strip()

    if is_zai_direct_requested and not is_zai_openrouter_requested:
        zai_direct_model = _resolve_zai_direct_model_name(requested_model)
        logger.info(
            "Direct request: Using Z.AI Coding endpoint model (Model: %s)",
            zai_direct_model,
        )
        direct_fn = pkg_attr("generate_zai_direct_response", generate_zai_direct_response)
        return await direct_fn(
            history=history,
            model=zai_direct_model,
            max_tokens=max_tokens,
            temperature=temperature,
            system_prompt=system_prompt,
            json_mode=json_mode,
            json_schema=json_schema,
        )

    if is_zai_openrouter_requested:
        zai_model = _resolve_zai_model_name(requested_model)
        logger.info("Direct request: Using OpenRouter Z.AI model (Model: %s)", zai_model)
        openrouter_fn = pkg_attr("generate_openrouter_response", generate_openrouter_response)
        return await openrouter_fn(
            history=history,
            model=zai_model,
            max_tokens=max_tokens,
            temperature=temperature,
            system_prompt=system_prompt,
            json_mode=json_mode,
        )

    if model == "gemini_google":
        gemini_model = effective_preferred_model or pkg_attr(
            "DEFAULT_GEMINI_MODEL", DEFAULT_GEMINI_MODEL
        )
        logger.info(
            f"Direct request: Using gemini with fallback chain (Primary: {gemini_model})"
        )
        try:
            gemini_fallback_fn = pkg_attr(
                "generate_gemini_response_with_fallback",
                generate_gemini_response_with_fallback,
            )
            return await gemini_fallback_fn(
                history=history,
                model=gemini_model,
                max_tokens=max_tokens,
                temperature=temperature,
                system_prompt=system_prompt,
                json_mode=json_mode,
                json_schema=json_schema,
            )
        except Exception as e:
            logger.error(f"All Gemini models failed: {e}")
            return f"Error: All Gemini models are currently unavailable. {str(e)[:200]}"

    error_msg = (
        f"Invalid LLM model: {model}. "
        "Choose 'gemma_local', 'gemini_google', 'zai_openrouter', or 'zai_direct'."
    )
    logger.error(error_msg)
    return error_msg
