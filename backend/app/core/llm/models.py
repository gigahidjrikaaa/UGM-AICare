"""Active chat model registry, alias normalization, and model routing policy."""
from __future__ import annotations

import logging
import os
import sys
from typing import List, Optional

from app.core.llm.config import (
    DEFAULT_GEMINI_MODEL,
    GEMINI_AUTO_MODEL_ALIAS,
    GEMINI_FLASH_MODEL,
    GEMINI_LITE_MODEL,
    GEMINI_PRO_MODEL,
    OPENROUTER_ZAI_MODEL,
    SUPPORTED_ZAI_CHAT_MODELS,
    SUPPORTED_ZAI_DIRECT_MODELS,
    ZAI_API_KEY,
    ZAI_DIRECT_MODEL,
    pkg_attr,
)
from app.core.llm_active_model_registry import (
    ActiveChatModelRegistry,
    build_supported_chat_models,
    is_zai_direct_model_name as _is_zai_direct_model_name,
    is_zai_model_name as _is_zai_model_name,
    normalize_active_chat_model as _normalize_active_chat_model_impl,
    normalize_openrouter_model_alias as _normalize_openrouter_model_alias_impl,
    normalize_zai_direct_model_alias as _normalize_zai_direct_model_alias_impl,
    resolve_zai_direct_model_name as _resolve_zai_direct_model_name_impl,
    resolve_zai_model_name as _resolve_zai_model_name_impl,
)

logger = logging.getLogger(__name__)


def _normalize_openrouter_model_alias(model_name: str) -> str:
    """Normalize common Z.AI aliases into OpenRouter model IDs."""
    return _normalize_openrouter_model_alias_impl(
        model_name, pkg_attr("OPENROUTER_ZAI_MODEL", OPENROUTER_ZAI_MODEL)
    )


def is_zai_model_name(model_name: Optional[str]) -> bool:
    """Return True when ``model_name`` points to a Z.AI model on OpenRouter."""
    return _is_zai_model_name(
        model_name, pkg_attr("OPENROUTER_ZAI_MODEL", OPENROUTER_ZAI_MODEL)
    )


def _normalize_zai_direct_model_alias(model_name: str) -> str:
    """Normalize direct Z.AI model aliases used by Coding endpoint."""
    return _normalize_zai_direct_model_alias_impl(
        model_name, pkg_attr("ZAI_DIRECT_MODEL", ZAI_DIRECT_MODEL)
    )


def is_zai_direct_model_name(model_name: Optional[str]) -> bool:
    """Return True when model name maps to a direct Z.AI Coding endpoint model."""
    return _is_zai_direct_model_name(
        model_name, pkg_attr("ZAI_DIRECT_MODEL", ZAI_DIRECT_MODEL)
    )


def _normalize_active_chat_model(model_name: Optional[str]) -> str:
    """Normalize admin-selected active chat model into a canonical value."""
    return _normalize_active_chat_model_impl(
        model_name,
        has_zai_api_key=bool(pkg_attr("ZAI_API_KEY", ZAI_API_KEY)),
        direct_default_model=pkg_attr("ZAI_DIRECT_MODEL", ZAI_DIRECT_MODEL),
        openrouter_default_model=pkg_attr("OPENROUTER_ZAI_MODEL", OPENROUTER_ZAI_MODEL),
        gemini_auto_alias=pkg_attr("GEMINI_AUTO_MODEL_ALIAS", GEMINI_AUTO_MODEL_ALIAS),
    )


default_active_chat_model = GEMINI_AUTO_MODEL_ALIAS
try:
    _ACTIVE_CHAT_MODEL = _normalize_active_chat_model(
        os.environ.get("ACTIVE_CHAT_MODEL", default_active_chat_model)
    )
except ValueError as exc:
    logger.warning(
        "Invalid ACTIVE_CHAT_MODEL value. Falling back to %s. Error: %s",
        default_active_chat_model,
        exc,
    )
    _ACTIVE_CHAT_MODEL = default_active_chat_model

_active_chat_model_registry = ActiveChatModelRegistry(_ACTIVE_CHAT_MODEL)


def _sync_active_model_from_legacy_global() -> None:
    """Two-way sync between ``app.core.llm._ACTIVE_CHAT_MODEL`` and the registry."""
    global _ACTIVE_CHAT_MODEL
    pkg = sys.modules.get("app.core.llm")
    registry_value = _active_chat_model_registry.get()

    candidate = _ACTIVE_CHAT_MODEL
    if pkg is not None and hasattr(pkg, "_ACTIVE_CHAT_MODEL"):
        pkg_value = getattr(pkg, "_ACTIVE_CHAT_MODEL")
        if pkg_value != registry_value:
            candidate = pkg_value

    if candidate == registry_value:
        return

    try:
        normalized = _normalize_active_chat_model(candidate)
    except ValueError:
        _ACTIVE_CHAT_MODEL = registry_value
        if pkg is not None:
            setattr(pkg, "_ACTIVE_CHAT_MODEL", registry_value)
        return

    _active_chat_model_registry.set(normalized)
    _ACTIVE_CHAT_MODEL = normalized
    if pkg is not None:
        setattr(pkg, "_ACTIVE_CHAT_MODEL", normalized)


def get_active_chat_model() -> str:
    """Get the runtime-active chat model used when request does not specify a model."""
    _sync_active_model_from_legacy_global()
    return _active_chat_model_registry.get()


def get_active_chat_provider() -> str:
    """Get the provider implied by the current active chat model."""
    active_model = pkg_attr("get_active_chat_model", get_active_chat_model)()
    if is_zai_direct_model_name(active_model):
        return "zai_coding_plan"
    if is_zai_model_name(active_model):
        return "zai_openrouter"
    return "gemini_google"


def set_active_chat_model(model_name: str) -> str:
    """Set runtime-active chat model and return normalized value."""
    normalized = _normalize_active_chat_model(model_name)
    global _ACTIVE_CHAT_MODEL
    _active_chat_model_registry.set(normalized)
    _ACTIVE_CHAT_MODEL = normalized
    pkg = sys.modules.get("app.core.llm")
    if pkg is not None:
        setattr(pkg, "_ACTIVE_CHAT_MODEL", normalized)
    return normalized


def get_supported_chat_models() -> List[str]:
    """Return deduplicated supported model list for admin controls."""
    return build_supported_chat_models(
        gemini_auto_alias=pkg_attr("GEMINI_AUTO_MODEL_ALIAS", GEMINI_AUTO_MODEL_ALIAS),
        direct_default_model=pkg_attr("ZAI_DIRECT_MODEL", ZAI_DIRECT_MODEL),
        supported_direct_models=SUPPORTED_ZAI_DIRECT_MODELS,
        openrouter_default_model=pkg_attr("OPENROUTER_ZAI_MODEL", OPENROUTER_ZAI_MODEL),
        supported_openrouter_models=SUPPORTED_ZAI_CHAT_MODELS,
        normalizer=_normalize_active_chat_model,
    )


def _resolve_zai_model_name(preferred_model: Optional[str]) -> str:
    """Resolve target Z.AI model, falling back to the configured default."""
    return _resolve_zai_model_name_impl(
        preferred_model,
        active_model=pkg_attr("get_active_chat_model", get_active_chat_model)(),
        openrouter_default_model=pkg_attr("OPENROUTER_ZAI_MODEL", OPENROUTER_ZAI_MODEL),
    )


def _resolve_zai_direct_model_name(preferred_model: Optional[str]) -> str:
    """Resolve target Z.AI direct model for Coding endpoint usage."""
    return _resolve_zai_direct_model_name_impl(
        preferred_model,
        active_model=pkg_attr("get_active_chat_model", get_active_chat_model)(),
        direct_default_model=pkg_attr("ZAI_DIRECT_MODEL", ZAI_DIRECT_MODEL),
    )


def select_gemini_model(
    *,
    intent: str | None,
    role: str | None,
    has_tools: bool,
    preferred_model: str | None = None,
) -> str:
    """Select a Gemini model based on intent/role and tool usage."""
    default_model = pkg_attr("DEFAULT_GEMINI_MODEL", DEFAULT_GEMINI_MODEL)
    lite_model = pkg_attr("GEMINI_LITE_MODEL", GEMINI_LITE_MODEL)
    flash_model = pkg_attr("GEMINI_FLASH_MODEL", GEMINI_FLASH_MODEL)
    pro_model = pkg_attr("GEMINI_PRO_MODEL", GEMINI_PRO_MODEL)
    auto_alias = pkg_attr("GEMINI_AUTO_MODEL_ALIAS", GEMINI_AUTO_MODEL_ALIAS)

    if preferred_model:
        allowed = {
            default_model,
            lite_model,
            flash_model,
            auto_alias,
        }
        allowed = {m for m in allowed if m}
        if preferred_model in allowed:
            return preferred_model
        logger.warning(
            "Rejected non-allowlisted preferred_model %r; using routing policy.",
            preferred_model,
        )

    active_model = pkg_attr("get_active_chat_model", get_active_chat_model)()
    if active_model != auto_alias:
        return active_model

    normalized_intent = (intent or "").lower()
    normalized_role = (role or "").lower()

    if normalized_role in ("admin", "counselor") and normalized_intent in (
        "analytics_query",
        "crisis_intervention",
        "emergency_escalation",
    ):
        return pro_model

    if normalized_intent in ("crisis_intervention", "emergency_escalation"):
        return pro_model

    if has_tools or normalized_intent in (
        "emotional_support",
        "appointment_scheduling",
        "information_inquiry",
    ):
        return flash_model

    return lite_model
