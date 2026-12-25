"""Gemini client pool, key rotation, cooldown tracking, and circuit breaker."""
from __future__ import annotations

import asyncio
import logging
import time
from typing import Any, Optional

from google import genai

from app.core.llm.config import (
    DEFAULT_GEMINI_MODEL,
    GEMINI_API_KEYS,
    GEMINI_FALLBACK_CHAIN,
    GEMINI_FLASH_MODEL,
    GEMINI_LITE_MODEL,
    GEMINI_PRO_MODEL,
    _MODEL_COOLDOWN_S,
    _MODEL_FAILURE_THRESHOLD,
    _MODEL_FAILURE_WINDOW_S,
    pkg_attr,
)
from app.core.llm_gemini_circuit_breaker import GeminiCircuitBreaker
from app.core.llm_gemini_fallback_policy import (
    extract_error_code,
    is_invalid_model_error,
    is_resource_exhausted_error,
    parse_retry_after_s,
)

logger = logging.getLogger(__name__)

_gemini_circuit_breaker = GeminiCircuitBreaker(
    failure_window_s=_MODEL_FAILURE_WINDOW_S,
    failure_threshold=_MODEL_FAILURE_THRESHOLD,
    cooldown_s=_MODEL_COOLDOWN_S,
)

_gemini_client: Optional[genai.Client] = None
_gemini_client_by_key: dict[int, genai.Client] = {}
_gemini_key_cooldowns: dict[int, float] = {}
_current_key_index: int = 0
_gemini_client_lock = asyncio.Lock()


def _select_gemini_key_index(force_rotate: bool) -> int:
    global _current_key_index
    api_keys = pkg_attr("GEMINI_API_KEYS", GEMINI_API_KEYS)
    cooldowns = pkg_attr("_gemini_key_cooldowns", _gemini_key_cooldowns)

    if not api_keys:
        logger.error("No GOOGLE_GENAI_API_KEYs found. Gemini API will not be available.")
        raise ValueError("Google API keys not configured.")

    start_idx = (_current_key_index + 1) % len(api_keys) if force_rotate else _current_key_index
    now = time.monotonic()
    chosen_idx: Optional[int] = None

    for offset in range(len(api_keys)):
        idx = (start_idx + offset) % len(api_keys)
        if cooldowns.get(idx, 0.0) <= now:
            chosen_idx = idx
            break

    if chosen_idx is None:
        earliest_idx = min(range(len(api_keys)), key=lambda i: cooldowns.get(i, 0.0))
        wait_s = max(0.0, cooldowns.get(earliest_idx, now) - now)
        logger.warning(
            "All Gemini API keys are in cooldown. Selecting index %s (ready in %.2fs).",
            earliest_idx,
            wait_s,
        )
        chosen_idx = earliest_idx

    _current_key_index = int(chosen_idx)
    return _current_key_index


def _get_or_create_gemini_client(key_index: int) -> genai.Client:
    if key_index in _gemini_client_by_key:
        return _gemini_client_by_key[key_index]
    api_keys = pkg_attr("GEMINI_API_KEYS", GEMINI_API_KEYS)
    try:
        client = genai.Client(api_key=api_keys[key_index])
    except Exception as e:
        logger.error(f"Failed to initialize Gemini client: {e}")
        raise
    _gemini_client_by_key[key_index] = client
    return client


def _current_gemini_key_fingerprint() -> tuple[int, str]:
    """Return (index, last4) for the currently-selected Gemini API key."""
    global _current_key_index
    idx = int(_current_key_index)
    api_keys = pkg_attr("GEMINI_API_KEYS", GEMINI_API_KEYS)
    try:
        key = api_keys[idx]
    except Exception:
        return idx, "????"
    key_str = str(key or "")
    return idx, (key_str[-4:] if len(key_str) >= 4 else "????")


def _record_model_failure(model: str) -> None:
    _gemini_circuit_breaker.record_failure(model)


def _record_model_success(model: str) -> None:
    _gemini_circuit_breaker.record_success(model)


def _is_model_open(model: str) -> bool:
    return _gemini_circuit_breaker.is_open(model)


def get_gemini_circuit_breaker_status(models: Optional[list[str]] = None) -> list[dict[str, Any]]:
    """Return circuit breaker status for observability."""
    if models is None:
        models = list({
            pkg_attr("DEFAULT_GEMINI_MODEL", DEFAULT_GEMINI_MODEL),
            pkg_attr("GEMINI_LITE_MODEL", GEMINI_LITE_MODEL),
            pkg_attr("GEMINI_FLASH_MODEL", GEMINI_FLASH_MODEL),
            pkg_attr("GEMINI_PRO_MODEL", GEMINI_PRO_MODEL),
            *pkg_attr("GEMINI_FALLBACK_CHAIN", GEMINI_FALLBACK_CHAIN),
        })
    return _gemini_circuit_breaker.get_status(models)


async def _mark_gemini_key_cooldown(retry_after_s: float | None) -> None:
    api_keys = pkg_attr("GEMINI_API_KEYS", GEMINI_API_KEYS)
    if not api_keys:
        return

    min_cooldown_s = 5.0
    max_cooldown_s = 120.0
    cooldown_s = retry_after_s if retry_after_s is not None else min_cooldown_s
    cooldown_s = max(min_cooldown_s, min(cooldown_s, max_cooldown_s))
    key_idx, key_last4 = pkg_attr(
        "_current_gemini_key_fingerprint", _current_gemini_key_fingerprint
    )()

    async with _gemini_client_lock:
        cooldowns = pkg_attr("_gemini_key_cooldowns", _gemini_key_cooldowns)
        cooldowns[key_idx] = time.monotonic() + cooldown_s

    logger.warning(
        "Cooling down Gemini API key index %s (last4=%s) for %.2fs.",
        key_idx,
        key_last4,
        cooldown_s,
    )


async def get_gemini_client(force_rotate: bool = False) -> genai.Client:
    """Get Gemini client, optionally rotating to the next API key."""
    global _gemini_client
    api_keys = pkg_attr("GEMINI_API_KEYS", GEMINI_API_KEYS)

    async with _gemini_client_lock:
        prev_idx = _current_key_index
        selected_idx = _select_gemini_key_index(force_rotate)

        if force_rotate:
            logger.info(
                "Rotating Gemini API key: %s -> %s (key ending in ...%s)",
                prev_idx,
                selected_idx,
                api_keys[selected_idx][-4:],
            )
        client = _get_or_create_gemini_client(selected_idx)
        _gemini_client = client
        return client


def _is_invalid_model_error(status_code: int, error_msg: str) -> bool:
    return is_invalid_model_error(status_code, error_msg)


def _parse_retry_after_s(error_msg: str) -> float | None:
    return parse_retry_after_s(error_msg)


def _extract_error_code(error: Exception) -> int:
    return extract_error_code(error)


def _is_resource_exhausted_error(status_code: int, error_msg: str) -> bool:
    return is_resource_exhausted_error(status_code, error_msg)
