"""GeminiSTAClassifier orchestrating tiered prescreen, cache, and CoT assessment."""
from __future__ import annotations

import logging
from typing import Any, Mapping, Optional

from app.agents.sta.schemas import STAClassifyRequest, STAClassifyResponse

from .cache import cache_assessment, get_cached_assessment
from .cot_assessment import failsafe_response, run_cot_assessment
from .prescreen import build_response_from_rules, rule_based_prescreen

logger = logging.getLogger(__name__)


class GeminiSTAClassifier:
    """Efficient Gemini-based STA classifier with smart triggering."""

    def __init__(self) -> None:
        """Initialize Gemini STA classifier."""
        self.name = "Gemini-based STA (Efficient)"
        logger.info(f"✅ {self.name} initialized")

    def is_available(self) -> bool:
        """Always available (no ML dependencies)."""
        return True

    async def classify(
        self,
        payload: STAClassifyRequest,
        *,
        context: Mapping[str, Any] | None = None,
    ) -> STAClassifyResponse:
        """Classify message with efficient tiered approach."""
        text = payload.text.lower()
        context = context or {}

        prescreen_result = self._rule_based_prescreen(text)

        if prescreen_result["skip_gemini"]:
            logger.info(
                f"📋 Rule-based decision: {prescreen_result['decision']} "
                f"(reason: {prescreen_result['reason']})"
            )
            return self._build_response_from_rules(prescreen_result, text)

        cached = await self._get_cached_assessment(payload, context)
        if cached:
            logger.info("💾 Using cached assessment (recent low-risk)")
            return cached

        logger.info("🤖 Gemini assessment required (ambiguous message)")
        gemini_result = await self._gemini_chain_of_thought_assessment(
            payload.text,
            context,
        )

        if gemini_result.risk_level <= 1:
            await self._cache_assessment(payload, gemini_result, context)

        return gemini_result

    def _rule_based_prescreen(self, text: str) -> dict:
        return rule_based_prescreen(text)

    def _build_response_from_rules(
        self, prescreen: dict, text: str
    ) -> STAClassifyResponse:
        return build_response_from_rules(prescreen, text)

    async def _gemini_chain_of_thought_assessment(
        self,
        message: str,
        context: Mapping[str, Any],
    ) -> STAClassifyResponse:
        return await run_cot_assessment(message, context)

    def _failsafe_response(self, text: str, reason: str) -> STAClassifyResponse:
        return failsafe_response(text, reason)

    async def _get_cached_assessment(
        self,
        payload: STAClassifyRequest,
        context: Mapping[str, Any],
    ) -> Optional[STAClassifyResponse]:
        return await get_cached_assessment(payload, context)

    async def _cache_assessment(
        self,
        payload: STAClassifyRequest,
        result: STAClassifyResponse,
        context: Mapping[str, Any],
    ) -> None:
        await cache_assessment(payload, result, context)
