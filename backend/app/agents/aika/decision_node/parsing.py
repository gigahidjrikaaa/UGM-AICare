"""Pure parsing, conversation-end detection, and routing helpers for Aika decision node."""
from __future__ import annotations

import json
import logging
import re
from datetime import datetime, timedelta
from typing import Any, Optional

from app.agents.aika.message_classifier import (
    detect_crisis_keywords as _detect_crisis_keywords,
    detect_passive_distress_signals as _detect_passive_distress_signals,
    requests_structured_support as _requests_structured_support,
)
from app.agents.shared.crisis_text_normalizer import is_non_personal_contextual_reference

logger = logging.getLogger(__name__)

_CONVERSATION_END_SIGNALS: frozenset[str] = frozenset({
    "goodbye",
    "bye",
    "terima kasih banyak",
    "sampai jumpa",
    "selesai",
    "sudah cukup",
    "thanks bye",
    "see you",
    "sampai nanti",
})

_CRISIS_HOLDING_RESPONSE: str = (
    "Aku dengar kamu, dan kamu tidak sendirian sekarang. "
    "Biarkan aku ambilkan dukungan untukmu sebentar ya."
)

_DECISION_JSON_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "intent": {"type": "string"},
        "intent_confidence": {"type": "number"},
        "needs_agents": {"type": "boolean"},
        "next_step": {"type": "string", "enum": ["tca", "cma", "ia", "none"]},
        "reasoning": {"type": "string"},
        "immediate_risk": {
            "type": "string",
            "enum": ["none", "low", "moderate", "high", "critical"],
        },
        "crisis_keywords": {
            "type": "array",
            "items": {"type": "string"},
        },
        "risk_reasoning": {"type": "string"},
        "analytics_params": {
            "type": "object",
            "properties": {
                "question_id": {"type": "string"},
                "start_date": {"type": "string"},
                "end_date": {"type": "string"},
            },
        },
    },
    "required": ["intent", "needs_agents", "next_step", "immediate_risk"],
}

_DECISION_MAX_PARSE_ATTEMPTS = 2

_DECISION_SYSTEM_PROMPT = (
    "You are the routing classifier for Aika, a mental-health companion for "
    "Indonesian university students. Your only task is to classify the user's "
    "message and emit the routing JSON defined by the decision criteria in the "
    "user message. You are not Aika: do not respond to the user, do not "
    "reassure them, and output no text outside the JSON object.\n"
    "Safety overrides always win: if the message signals self-harm, suicide, "
    "or immediate danger, set immediate_risk to 'high' or 'critical' and "
    "route to 'cma' (needs_agents=true)."
)


def _parse_llm_decision(response_text: str) -> dict[str, Any]:
    """Parse and validate the JSON decision string returned by Gemini."""
    cleaned = response_text.strip()
    if "```" in cleaned:
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.MULTILINE)
        cleaned = re.sub(r"\s*```$", "", cleaned, flags=re.MULTILINE)
        cleaned = cleaned.strip()

    try:
        decision = json.loads(cleaned)
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", cleaned)
        if not match:
            raise
        decision = json.loads(match.group(0))
    if not isinstance(decision, dict):
        raise ValueError(
            "LLM decision must be a JSON object, got %s" % type(decision).__name__
        )

    missing = {"intent", "needs_agents"} - decision.keys()
    if missing:
        raise ValueError("Decision JSON missing required fields: %s" % missing)

    return decision


def _detect_conversation_end(
    message: str,
    last_message_timestamp: Optional[float],
    now_ts: float,
    *,
    inactivity_threshold_s: int = 300,
) -> bool:
    """Return True when the conversation appears to have ended."""
    if (
        last_message_timestamp is not None
        and (now_ts - last_message_timestamp) > inactivity_threshold_s
    ):
        return True
    lowered = message.lower()
    return any(signal in lowered for signal in _CONVERSATION_END_SIGNALS)


def _parse_analytics_params(decision: dict[str, Any]) -> dict[str, Any]:
    """Extract and validate analytics date-range params from the LLM decision."""
    if decision.get("intent") != "analytics_query" or "analytics_params" not in decision:
        return {}

    params = decision["analytics_params"]
    result: dict[str, Any] = {"question_id": params.get("question_id")}

    try:
        result["start_date"] = (
            datetime.strptime(params["start_date"], "%Y-%m-%d")
            if params.get("start_date")
            else datetime.now() - timedelta(days=30)
        )
        result["end_date"] = (
            datetime.strptime(params["end_date"], "%Y-%m-%d")
            if params.get("end_date")
            else datetime.now()
        )
    except (ValueError, KeyError) as exc:
        logger.warning(
            "Failed to parse analytics dates (%s) — defaulting to 30-day window.", exc
        )
        result["start_date"] = datetime.now() - timedelta(days=30)
        result["end_date"] = datetime.now()

    return result


def _compute_routing(
    decision: dict[str, Any],
    normalized_role: str,
    message: str,
) -> dict[str, Any]:
    """Derive all routing fields from the parsed LLM decision."""
    next_step_raw = decision.get("next_step", "none").lower()
    immediate_risk = decision.get("immediate_risk", "none")
    intent = decision.get("intent", "unknown")
    agent_reasoning = decision.get("reasoning", "No reasoning provided")

    if normalized_role == "user":
        if next_step_raw in ("tca", "cma"):
            needs_agents: bool = True
            routed_to: str = next_step_raw
        elif next_step_raw == "sta":
            if immediate_risk in ("moderate", "high", "critical"):
                needs_agents = True
                routed_to = "cma" if immediate_risk in ("high", "critical") else "tca"
            else:
                needs_agents, routed_to = False, "none"
        else:
            needs_agents, routed_to = False, "none"
    else:
        needs_agents = bool(decision.get("needs_agents", False))
        routed_to = next_step_raw

    updates: dict[str, Any] = {
        "intent": intent,
        "intent_confidence": decision.get("intent_confidence", 0.5),
        "needs_agents": needs_agents,
        "agent_reasoning": agent_reasoning,
        "immediate_risk_level": immediate_risk,
        "crisis_keywords_detected": decision.get("crisis_keywords", []),
        "risk_reasoning": decision.get("risk_reasoning", ""),
        "needs_cma_escalation": False,
        "sta_context": {
            "intent": intent,
            "next_step": routed_to,
            "severity": immediate_risk,
        },
    }

    if immediate_risk in ("high", "critical"):
        updates.update({
            "needs_cma_escalation": True,
            "needs_agents": True,
            "sta_context": {
                **updates.get("sta_context", {}),
                "next_step": "cma",
            },
            "_holding_response": _CRISIS_HOLDING_RESPONSE,
        })
    elif immediate_risk == "moderate":
        updates["sta_context"] = {
            **updates.get("sta_context", {}),
            "next_step": "tca",
        }
        updates["needs_agents"] = True
    elif immediate_risk == "low" and intent in ("emotional_support", "crisis"):
        if _requests_structured_support(message):
            updates["sta_context"] = {
                **updates.get("sta_context", {}),
                "next_step": "tca",
            }
            updates["needs_agents"] = True
        else:
            updates["sta_context"] = {
                **updates.get("sta_context", {}),
                "next_step": "none",
            }
            updates["needs_agents"] = False
    elif intent == "analytics_query" and normalized_role in ("admin", "counselor"):
        updates["sta_context"] = {
            **updates.get("sta_context", {}),
            "next_step": "ia",
        }
        updates["needs_agents"] = True
    else:
        sta_next_step = updates.get("sta_context", {}).get("next_step", "none")
        if updates["needs_agents"] and (not sta_next_step or sta_next_step == "none"):
            if immediate_risk in ("high", "critical"):
                updates["sta_context"]["next_step"] = "cma"
            elif immediate_risk == "moderate":
                updates["sta_context"]["next_step"] = "tca"
            elif normalized_role in ("admin", "counselor") and "analytics" in agent_reasoning.lower():
                updates["sta_context"]["next_step"] = "ia"
            else:
                updates["needs_agents"] = False
                updates["sta_context"]["next_step"] = "none"
                logger.warning(
                    "needs_agents=True with no valid next_step resolved; safe direct-response."
                )

    if normalized_role in ("user", "peer_supporter") and updates.get("immediate_risk_level") not in (
        "high",
        "critical",
    ):
        crisis_hits = _detect_crisis_keywords(message)
        if crisis_hits:
            if updates.get("immediate_risk_level") in ("none", "low") and is_non_personal_contextual_reference(message):
                logger.info(
                    "Deterministic crisis re-check suppressed for non-personal "
                    "academic/news context: hits=%s",
                    crisis_hits,
                )
            else:
                logger.warning(
                    "Deterministic crisis re-check: keywords %s in message but LLM "
                    "risk was %s — escalating to CMA.",
                    crisis_hits,
                    updates.get("immediate_risk_level"),
                )
                updates.update({
                    "intent": "crisis_intervention",
                    "immediate_risk_level": "high",
                    "needs_agents": True,
                    "needs_cma_escalation": True,
                    "crisis_keywords_detected": crisis_hits,
                    "sta_context": {
                        **updates.get("sta_context", {}),
                        "next_step": "cma",
                    },
                    "agent_reasoning": (
                        "Crisis keyword detected but LLM under-triaged risk; "
                        "deterministic escalation to CMA."
                    ),
                    "_holding_response": _CRISIS_HOLDING_RESPONSE,
                })

    if normalized_role in ("user", "peer_supporter") and updates.get("immediate_risk_level") in (
        "none",
        "low",
    ):
        passive_hits = _detect_passive_distress_signals(message)
        if passive_hits:
            logger.warning(
                "Deterministic passive distress re-check: signals %s in message "
                "but LLM risk was %s — flooring to TCA (moderate).",
                passive_hits,
                updates.get("immediate_risk_level"),
            )
            updates.update({
                "immediate_risk_level": "moderate",
                "needs_agents": True,
                "needs_cma_escalation": False,
                "passive_distress_signals_detected": passive_hits,
                "sta_context": {
                    **updates.get("sta_context", {}),
                    "next_step": "tca",
                    "severity": "moderate",
                },
                "agent_reasoning": (
                    "Indirect/passive distress signal detected (Tier 2) while LLM "
                    "triaged low/none; deterministic floor to TCA."
                ),
            })

    return updates
