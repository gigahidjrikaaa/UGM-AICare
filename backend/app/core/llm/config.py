"""Configuration constants, model aliases, and exceptions for LLM routing."""
from __future__ import annotations

import logging
import os
import sys
from typing import Any, Literal, Optional

from dotenv import find_dotenv, load_dotenv

load_dotenv(find_dotenv())

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def pkg_attr(name: str, default: Any) -> Any:
    """Resolve an attribute from ``app.core.llm`` if loaded, supporting monkeypatches."""
    pkg = sys.modules.get("app.core.llm")
    if pkg is not None and hasattr(pkg, name):
        return getattr(pkg, name)
    return default


# Load primary key and any additional keys (GOOGLE_GENAI_API_KEY_2, _3, etc.)
GEMINI_API_KEYS: list[str] = []
if os.environ.get("GOOGLE_GENAI_API_KEY"):
    GEMINI_API_KEYS.append(os.environ["GOOGLE_GENAI_API_KEY"])

for i in range(2, 6):
    key = os.environ.get(f"GOOGLE_GENAI_API_KEY_{i}")
    if key:
        GEMINI_API_KEYS.append(key)

logger.info(f"Loaded {len(GEMINI_API_KEYS)} Gemini API keys for rotation.")

GOOGLE_API_KEY: Optional[str] = GEMINI_API_KEYS[0] if GEMINI_API_KEYS else None

# Gemini / Gemma models confirmed usable in AI Studio
GEMMA_4_31B_MODEL = os.environ.get("GEMMA_4_31B_MODEL", "gemma-4-31b-it")
GEMMA_4_26B_MODEL = os.environ.get("GEMMA_4_26B_MODEL", "gemma-4-26b-a4b-it")
GEMINI_BACKSTOP_MODEL = os.environ.get("GEMINI_BACKSTOP_MODEL", "gemini-3.1-flash-lite-preview")

DEFAULT_GEMINI_MODEL = GEMMA_4_31B_MODEL
GEMINI_LITE_MODEL = GEMMA_4_26B_MODEL
GEMINI_FLASH_MODEL = GEMMA_4_26B_MODEL
GEMINI_PRO_MODEL = GEMMA_4_31B_MODEL

_MODEL_FAILURE_WINDOW_S = 60.0
_MODEL_FAILURE_THRESHOLD = 5
_MODEL_COOLDOWN_S = 60.0

GEMINI_FALLBACK_CHAIN = [
    GEMMA_4_31B_MODEL,
    GEMMA_4_26B_MODEL,
    GEMINI_BACKSTOP_MODEL,
]

DEFAULT_GEMMA_LOCAL_MODEL = "gemma-3-12b-it-gguf"

# OpenRouter (Z.AI model family)
OPENROUTER_BASE_URL = os.environ.get("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1").rstrip("/")
OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY")
OPENROUTER_TIMEOUT_S = float(os.environ.get("OPENROUTER_TIMEOUT_S", "90"))
OPENROUTER_ZAI_MODEL = os.environ.get("OPENROUTER_ZAI_MODEL", "z-ai/glm-4.7")

# Direct Z.AI Coding endpoint
ZAI_API_KEY = os.environ.get("ZAI_API_KEY")
ZAI_BASE_URL = os.environ.get("ZAI_BASE_URL", "https://api.z.ai/api/coding/paas/v4").rstrip("/")
ZAI_TIMEOUT_S = float(os.environ.get("ZAI_TIMEOUT_S", "90"))
ZAI_DIRECT_MODEL = os.environ.get("ZAI_DIRECT_MODEL", "glm-4.7")
ZAI_ACCEPT_LANGUAGE = os.environ.get("ZAI_ACCEPT_LANGUAGE", "en-US,en")

GEMINI_AUTO_MODEL_ALIAS = "gemini:auto"
SUPPORTED_ZAI_CHAT_MODELS: tuple[str, ...] = (
    "z-ai/glm-4.7",
    "z-ai/glm-4.7-flash",
)
SUPPORTED_ZAI_DIRECT_MODELS: tuple[str, ...] = (
    "glm-4.7",
    "glm-4.7-flash",
    "glm-4.6",
    "glm-4.5",
    "glm-4.5-air",
)

LLMProvider = Literal["gemini", "gemma_local", "zai_openrouter", "zai_direct"]

DEFAULT_PROVIDERS = {
    "gemini": DEFAULT_GEMINI_MODEL,
    "gemma_local": DEFAULT_GEMMA_LOCAL_MODEL,
    "zai_direct": ZAI_DIRECT_MODEL,
    "zai_openrouter": OPENROUTER_ZAI_MODEL,
}


class GeminiResourceExhaustedError(RuntimeError):
    """Raised when Gemini returns RESOURCE_EXHAUSTED and we cannot recover."""

    def __init__(
        self,
        *,
        model: str,
        api_key_index: int,
        api_key_last4: str,
        retry_after_s: float | None,
        message: str,
    ) -> None:
        super().__init__(message)
        self.model = model
        self.api_key_index = api_key_index
        self.api_key_last4 = api_key_last4
        self.retry_after_s = retry_after_s
