"""Gemini-powered Therapeutic Coach Plan Generator package."""
from __future__ import annotations

from app.agents.tca.schemas import PlanStep, ResourceCard

from .fallbacks import (
    _get_default_resources,
    _get_fallback_plan,
    _repair_truncated_json,
)
from .generator import generate_gemini_response, generate_personalized_plan
from .prompts import (
    BEHAVIORAL_ACTIVATION_SYSTEM_PROMPT,
    BREAK_DOWN_PROBLEM_SYSTEM_PROMPT,
    CALM_DOWN_SYSTEM_PROMPT,
    COGNITIVE_RESTRUCTURING_SYSTEM_PROMPT,
    GENERAL_COPING_SYSTEM_PROMPT,
    _CRISIS_BACKSTOP,
    _build_user_prompt,
    _get_system_prompt,
)

__all__ = [
    "BEHAVIORAL_ACTIVATION_SYSTEM_PROMPT",
    "BREAK_DOWN_PROBLEM_SYSTEM_PROMPT",
    "CALM_DOWN_SYSTEM_PROMPT",
    "COGNITIVE_RESTRUCTURING_SYSTEM_PROMPT",
    "GENERAL_COPING_SYSTEM_PROMPT",
    "PlanStep",
    "ResourceCard",
    "_CRISIS_BACKSTOP",
    "_build_user_prompt",
    "_get_default_resources",
    "_get_fallback_plan",
    "_get_system_prompt",
    "_repair_truncated_json",
    "generate_gemini_response",
    "generate_personalized_plan",
]
