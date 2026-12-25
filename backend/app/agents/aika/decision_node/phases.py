"""Cohesive phase helpers decomposing aika_decision_node."""
from __future__ import annotations

import json
import logging
import sys
import time
from typing import Any, Optional, cast

from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.aika.message_classifier import is_smalltalk_message as _is_smalltalk_message
from app.agents.aika.prompt_builder import build_smalltalk_response as _build_smalltalk_response
from app.agents.execution_tracker import execution_tracker as _default_tracker
from app.agents.graph_state import AikaOrchestratorState

from .autopilot import _evaluate_autopilot_policy, _maybe_enqueue_conversation_end_sta
from .direct_response import _generate_direct_response
from .discordance import _apply_screening_discordance_policy
from .fallbacks import _smalltalk_blocked_by_crisis
from .llm_caller import _call_decision_llm, _record_decision_audit
from .parsing import (
    _DECISION_MAX_PARSE_ATTEMPTS,
    _compute_routing,
    _detect_conversation_end,
    _parse_analytics_params,
    _parse_llm_decision,
)

logger = logging.getLogger(__name__)


def _pkg_attr(name: str, default: Any) -> Any:
    pkg = sys.modules.get(__package__) if __package__ else None
    return getattr(pkg, name, default) if pkg is not None else default


async def handle_smalltalk_short_circuit(
    *,
    state: AikaOrchestratorState,
    db: AsyncSession,
    normalized_role: str,
    current_message: str,
    execution_id: Optional[str],
    start_time: float,
) -> bool:
    """Handle deterministic smalltalk route when safe; return True if handled."""
    if normalized_role != "user" or not _is_smalltalk_message(current_message):
        return False

    gate_fn = _pkg_attr("_smalltalk_blocked_by_crisis", _smalltalk_blocked_by_crisis)
    blocked, crisis_hits_smalltalk = gate_fn(
        current_message, state.get("conversation_history")
    )
    if blocked:
        logger.warning(
            "Smalltalk-like message suppressed from short-circuit: "
            "crisis_hits=%d — deferring to LLM decision.",
            len(crisis_hits_smalltalk),
        )
        return False

    cast(dict[str, Any], state).update({
        "intent": "casual_chat",
        "intent_confidence": 1.0,
        "needs_agents": False,
        "next_step": "none",
        "agent_reasoning": (
            "Deterministic smalltalk route (no agent/tool invocation needed)."
        ),
        "immediate_risk_level": "none",
        "crisis_keywords_detected": [],
        "risk_reasoning": "No distress or risk signal detected from greeting/smalltalk.",
        "aika_direct_response": _build_smalltalk_response(normalized_role),
        "response_source": "aika_direct",
    })
    state["final_response"] = state.get("aika_direct_response")
    state.setdefault("execution_path", []).append("aika_decision")

    tracker = _pkg_attr("execution_tracker", _default_tracker)
    elapsed_ms = (time.time() - start_time) * 1000
    if execution_id:
        tracker.complete_node(
            execution_id,
            "aika::decision",
            metrics={
                "intent": "casual_chat",
                "needs_agents": False,
                "duration_ms": elapsed_ms,
            },
        )
    logger.info("Aika Decision (deterministic smalltalk): duration=%.0fms", elapsed_ms)

    audit_fn = _pkg_attr("_record_decision_audit", _record_decision_audit)
    audit_id = await audit_fn(
        db,
        state,
        raw_decision={
            "mode": "deterministic_smalltalk",
            "message": current_message,
            "decision": {
                "intent": state.get("sta_context", {}).get("intent"),
                "needs_agents": state.get("needs_agents"),
                "next_step": state.get("sta_context", {}).get("next_step"),
                "immediate_risk": state.get("immediate_risk_level"),
            },
        },
    )
    if audit_id:
        state["decision_event_id"] = audit_id

    enqueue_fn = _pkg_attr("_maybe_enqueue_conversation_end_sta", _maybe_enqueue_conversation_end_sta)
    try:
        await enqueue_fn(state, db, current_message, recompute=True)
    except Exception as enqueue_err:
        logger.error(
            "Failed to enqueue end-of-conversation STA analysis on smalltalk route: %s",
            enqueue_err,
            exc_info=True,
        )
    return True


async def run_decision_llm_with_retry(
    decision_prompt: str,
    preferred_model: str,
) -> tuple[Optional[dict[str, Any]], bool, Optional[Exception], str]:
    """Invoke decision LLM and parse JSON with a deterministic retry."""
    call_llm_fn = _pkg_attr("_call_decision_llm", _call_decision_llm)
    parse_fn = _pkg_attr("_parse_llm_decision", _parse_llm_decision)

    response_text = await call_llm_fn(decision_prompt, preferred_model)
    decision: Optional[dict[str, Any]] = None
    parse_failed = False
    parse_error: Optional[Exception] = None

    for attempt in range(1, _DECISION_MAX_PARSE_ATTEMPTS + 1):
        if attempt > 1:
            logger.info(
                "Retrying decision LLM call (attempt %d/%d).",
                attempt,
                _DECISION_MAX_PARSE_ATTEMPTS,
            )
            response_text = await call_llm_fn(decision_prompt, preferred_model)
        try:
            decision = parse_fn(response_text)
            break
        except (json.JSONDecodeError, ValueError) as err:
            parse_error = err
            parse_failed = True
            logger.warning(
                "Decision JSON parse failed (attempt %d/%d): %s",
                attempt,
                _DECISION_MAX_PARSE_ATTEMPTS,
                err,
            )
            logger.debug("Raw response: %.200s", response_text)

    return decision, parse_failed, parse_error, response_text


async def apply_decision_routing_and_response(
    *,
    state: AikaOrchestratorState,
    db: AsyncSession,
    decision: dict[str, Any],
    parse_failed: bool,
    current_message: str,
    system_instruction: str,
    normalized_role: str,
    personal_memory_block: str,
    execution_id: Optional[str],
    token_callback: Optional[Any],
) -> dict[str, Any]:
    """Compute routing, run discordance & autopilot policies, and generate direct reply."""
    tracker = _pkg_attr("execution_tracker", _default_tracker)
    tracker.record_decision_parse_outcome(
        execution_id=execution_id,
        initial_parse_failed=parse_failed,
        repaired=parse_failed,
    )

    compute_routing_fn = _pkg_attr("_compute_routing", _compute_routing)
    parse_analytics_fn = _pkg_attr("_parse_analytics_params", _parse_analytics_params)
    detect_end_fn = _pkg_attr("_detect_conversation_end", _detect_conversation_end)
    discordance_fn = _pkg_attr("_apply_screening_discordance_policy", _apply_screening_discordance_policy)
    autopilot_fn = _pkg_attr("_evaluate_autopilot_policy", _evaluate_autopilot_policy)
    direct_fn = _pkg_attr("_generate_direct_response", _generate_direct_response)

    routing = compute_routing_fn(decision, normalized_role, current_message)
    holding_response: Optional[str] = routing.pop("_holding_response", None)

    cast(dict[str, Any], state).update(parse_analytics_fn(decision))
    cast(dict[str, Any], state).update(routing)

    if holding_response and not state.get("aika_direct_response"):
        state["aika_direct_response"] = holding_response

    now_ts = time.time()
    state["conversation_ended"] = detect_end_fn(
        current_message,
        state.get("last_message_timestamp"),
        now_ts,
    )
    state["last_message_timestamp"] = now_ts

    await discordance_fn(state, normalized_role, db)

    cast(dict[str, Any], state).update({
        "autopilot_action_id": None,
        "autopilot_action_type": None,
        "autopilot_policy_decision": None,
    })
    autopilot_patches = await autopilot_fn(state, normalized_role, db)
    cast(dict[str, Any], state).update(autopilot_patches)

    if state.get("immediate_risk_level", "none") != "none":
        logger.info(
            "Immediate Risk: %s (reasoning: %.100s)",
            state.get("immediate_risk_level"),
            state.get("risk_reasoning", ""),
        )

    if not state.get("needs_agents"):
        result = await direct_fn(
            state,
            system_instruction,
            normalized_role,
            personal_memory_block,
            execution_id,
            db,
            stream_callback=token_callback,
        )
        state["preferred_model"] = result.preferred_model
        state["aika_direct_response"] = result.response_text
        state["final_response"] = result.response_text
        state["response_source"] = result.response_source
        if result.tool_calls:
            state["agents_invoked"] = ["AikaTools"]
            state["tool_calls"] = result.tool_calls

    return decision


async def finalize_decision_node(
    *,
    state: AikaOrchestratorState,
    db: AsyncSession,
    current_message: str,
    raw_decision_payload: dict[str, Any],
    execution_id: Optional[str],
    start_time: float,
) -> None:
    """Record execution tracking, decision audit, and end-of-conversation STA queue."""
    state.setdefault("execution_path", []).append("aika_decision")
    elapsed_ms = (time.time() - start_time) * 1000

    tracker = _pkg_attr("execution_tracker", _default_tracker)
    if execution_id:
        tracker.complete_node(
            execution_id,
            "aika::decision",
            metrics={
                "intent": state.get("sta_context", {}).get("intent"),
                "needs_agents": state.get("needs_agents"),
                "duration_ms": elapsed_ms,
            },
        )
    logger.info(
        "Aika Decision: intent=%s, needs_agents=%s, duration=%.0fms",
        state.get("sta_context", {}).get("intent"),
        state.get("needs_agents"),
        elapsed_ms,
    )

    audit_fn = _pkg_attr("_record_decision_audit", _record_decision_audit)
    audit_id = await audit_fn(db, state, raw_decision=raw_decision_payload)
    if audit_id:
        state["decision_event_id"] = audit_id

    enqueue_fn = _pkg_attr("_maybe_enqueue_conversation_end_sta", _maybe_enqueue_conversation_end_sta)
    await enqueue_fn(state, db, current_message, recompute=False)
