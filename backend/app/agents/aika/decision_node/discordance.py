"""Affective discordance detection and deterministic routing override policy."""
from __future__ import annotations

import logging
import sys
from typing import Any, Literal, Optional, cast

from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graph_state import AikaOrchestratorState

logger = logging.getLogger(__name__)

_CONCERNING_DISCORDANCE_INTENTS: frozenset[str] = frozenset({
    "crisis",
    "emotional_support",
    "panic",
    "self_harm",
})

_CONCERNING_DISCORDANCE_TERMS: frozenset[str] = frozenset({
    "putus asa",
    "hopeless",
    "nggak sanggup",
    "tidak sanggup",
    "berat banget",
    "hampa",
    "empty",
    "overwhelmed",
    "nggak kuat",
    "tidak kuat",
    "kesepian",
    "sendiri",
})


def _has_concerning_discordance_context(
    *,
    message: str,
    intent: Optional[str],
    crisis_keywords: list[str],
) -> bool:
    """Return True when context indicates elevated concern around discordance."""
    if crisis_keywords:
        return True

    normalized_intent = str(intent or "").lower()
    if normalized_intent in _CONCERNING_DISCORDANCE_INTENTS:
        return True

    lowered_message = message.lower()
    return any(term in lowered_message for term in _CONCERNING_DISCORDANCE_TERMS)


def _compute_high_discordance_routing_override(
    *,
    discordance_level: str,
    immediate_risk_level: Optional[str],
    needs_agents: bool,
    next_step: Optional[str],
    intent: Optional[str],
    message: str,
    crisis_keywords: list[str],
) -> dict[str, Any]:
    """Derive deterministic routing override for high discordance scenarios."""
    patch: dict[str, Any] = {
        "discordance_concerning_context": False,
        "discordance_escalated": False,
    }

    if discordance_level != "high":
        return patch

    immediate_risk = str(immediate_risk_level or "none").lower()
    concerning_context = (
        immediate_risk in {"moderate", "high", "critical"}
        or _has_concerning_discordance_context(
            message=message,
            intent=intent,
            crisis_keywords=crisis_keywords,
        )
    )
    patch["discordance_concerning_context"] = concerning_context

    if not concerning_context:
        return patch

    if immediate_risk in {"moderate", "high", "critical"}:
        return patch

    normalized_next_step = str(next_step or "none").lower()
    if needs_agents and normalized_next_step in {"tca", "cma"}:
        return patch

    patch.update(
        {
            "needs_agents": True,
            "sta_context": {
                "next_step": "tca",
            },
            "discordance_escalated": True,
        }
    )
    return patch


def _normalize_discordance_level(value: Optional[str]) -> Literal["none", "low", "medium", "high"]:
    """Normalize discordance level from free-form text into supported literals."""
    lowered = str(value or "none").lower()
    if lowered in {"none", "low", "medium", "high"}:
        return cast(Literal["none", "low", "medium", "high"], lowered)
    return "none"


async def _apply_screening_discordance_policy(
    state: AikaOrchestratorState,
    normalized_role: str,
    db: AsyncSession,
) -> None:
    """Load screening-awareness context and apply deterministic discordance policy."""
    user_id = state.get("user_id")
    if normalized_role != "user" or not isinstance(user_id, int) or user_id <= 0:
        return

    try:
        from app.agents.aika.screening_awareness import (
            get_screening_aware_prompt_addition,
        )

        addition, gap_analysis = await get_screening_aware_prompt_addition(
            db=db,
            user_id=user_id,
            conversation_history=state.get("conversation_history", []),
            current_message=state.get("message", ""),
            session_id=state.get("session_id"),
        )
    except Exception as exc:
        logger.warning("Screening awareness failed (non-blocking): %s", exc)
        return

    pkg = sys.modules.get(__package__) if __package__ else None
    norm_fn = (
        getattr(pkg, "_normalize_discordance_level", _normalize_discordance_level)
        if pkg
        else _normalize_discordance_level
    )
    override_fn = (
        getattr(pkg, "_compute_high_discordance_routing_override", _compute_high_discordance_routing_override)
        if pkg
        else _compute_high_discordance_routing_override
    )

    discordance_level = norm_fn(gap_analysis.discordance_level)

    state["screening_prompt_addition"] = addition
    state["discordance_level"] = discordance_level
    state["discordance_reason"] = gap_analysis.discordance_reason

    patch = override_fn(
        discordance_level=discordance_level,
        immediate_risk_level=state.get("immediate_risk_level"),
        needs_agents=bool(state.get("needs_agents")),
        next_step=state.get("sta_context", {}).get("next_step"),
        intent=state.get("sta_context", {}).get("intent"),
        message=state.get("message", ""),
        crisis_keywords=state.get("crisis_keywords_detected") or [],
    )

    if patch.get("discordance_escalated"):
        prior_reasoning = str(state.get("agent_reasoning") or "").strip()
        policy_reason = (
            "High affective discordance with concerning context; "
            "deterministic escalation to TCA."
        )
        state["agent_reasoning"] = (
            f"{prior_reasoning} | {policy_reason}"
            if prior_reasoning
            else policy_reason
        )
        logger.info(
            "Discordance policy escalation applied for user %s: level=%s",
            user_id,
            gap_analysis.discordance_level,
        )

    if patch.get("sta_context"):
        state.setdefault("sta_context", {}).update(patch.pop("sta_context"))

    cast(dict[str, Any], state).update(patch)
