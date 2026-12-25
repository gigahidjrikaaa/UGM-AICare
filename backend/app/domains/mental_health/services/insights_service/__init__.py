"""Insights analytics service package for generating IA reports."""
from __future__ import annotations

from .constants import INSIGHTS_GEMINI_MODEL, K_ANONYMITY_THRESHOLD
from .service import InsightsService, get_insights_service

__all__ = [
    "INSIGHTS_GEMINI_MODEL",
    "K_ANONYMITY_THRESHOLD",
    "InsightsService",
    "get_insights_service",
]
