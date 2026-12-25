"""Aika decision node package — first node of the unified LangGraph orchestrator."""
from __future__ import annotations

from app.agents.execution_tracker import execution_tracker

from .autopilot import _evaluate_autopilot_policy, _maybe_enqueue_conversation_end_sta
from .direct_response import _DirectResponseResult, _generate_direct_response
from .discordance import (
    _CONCERNING_DISCORDANCE_INTENTS,
    _CONCERNING_DISCORDANCE_TERMS,
    _apply_screening_discordance_policy,
    _compute_high_discordance_routing_override,
    _has_concerning_discordance_context,
    _normalize_discordance_level,
)
from .fallbacks import (
    _AUTOPILOT_DENIED_RESPONSE,
    _build_model_error_fallback,
    _build_rate_limit_fallback,
    _smalltalk_blocked_by_crisis,
)
from .llm_caller import _call_decision_llm, _record_decision_audit
from .node import aika_decision_node
from .parsing import (
    _CONVERSATION_END_SIGNALS,
    _CRISIS_HOLDING_RESPONSE,
    _DECISION_JSON_SCHEMA,
    _DECISION_MAX_PARSE_ATTEMPTS,
    _DECISION_SYSTEM_PROMPT,
    _compute_routing,
    _detect_conversation_end,
    _parse_analytics_params,
    _parse_llm_decision,
)

__all__ = [
    "_AUTOPILOT_DENIED_RESPONSE",
    "_CONCERNING_DISCORDANCE_INTENTS",
    "_CONCERNING_DISCORDANCE_TERMS",
    "_CONVERSATION_END_SIGNALS",
    "_CRISIS_HOLDING_RESPONSE",
    "_DECISION_JSON_SCHEMA",
    "_DECISION_MAX_PARSE_ATTEMPTS",
    "_DECISION_SYSTEM_PROMPT",
    "_DirectResponseResult",
    "_apply_screening_discordance_policy",
    "_build_model_error_fallback",
    "_build_rate_limit_fallback",
    "_call_decision_llm",
    "_compute_high_discordance_routing_override",
    "_compute_routing",
    "_detect_conversation_end",
    "_evaluate_autopilot_policy",
    "_generate_direct_response",
    "_has_concerning_discordance_context",
    "_maybe_enqueue_conversation_end_sta",
    "_normalize_discordance_level",
    "_parse_analytics_params",
    "_parse_llm_decision",
    "_record_decision_audit",
    "_smalltalk_blocked_by_crisis",
    "aika_decision_node",
    "execution_tracker",
]
