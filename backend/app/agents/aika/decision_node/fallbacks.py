"""Fallback state-patch builders, crisis-gated smalltalk, and recovery phases."""
from __future__ import annotations

import logging
import sys
from typing import Any, Optional, cast

from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.aika.message_classifier import detect_crisis_keywords as _detect_crisis_keywords
from app.agents.execution_tracker import execution_tracker as _default_tracker
from app.agents.graph_state import AikaOrchestratorState
from app.core.crisis_resources import HOTLINE_LINE

from .direct_response import _generate_direct_response
from .llm_caller import _record_decision_audit
from .parsing import _CRISIS_HOLDING_RESPONSE

logger = logging.getLogger(__name__)

_AUTOPILOT_DENIED_RESPONSE: str = (
    "Aku belum bisa menjalankan aksi otomatis untuk konteks ini. "
    "Kita tetap bisa lanjut ngobrol dan cari langkah yang lebih aman ya."
)


def _pkg_attr(name: str, default: Any) -> Any:
    pkg = sys.modules.get(__package__) if __package__ else None
    return getattr(pkg, name, default) if pkg is not None else default


def _smalltalk_blocked_by_crisis(
    message: str, conversation_history: list[dict[str, Any]] | None
) -> tuple[bool, list[str]]:
    """Return (blocked, crisis_hits) for the deterministic smalltalk gate."""
    message_hits = _detect_crisis_keywords(message)
    recent_history = (conversation_history or [])[-6:]
    history_text = " ".join(
        str(msg.get("content") or "") for msg in recent_history if isinstance(msg, dict)
    )
    history_hits = [
        h for h in _detect_crisis_keywords(history_text) if h not in message_hits
    ]
    all_hits = message_hits + history_hits
    return bool(all_hits), all_hits


def _build_rate_limit_fallback(
    error_str: str, crisis_hits: list[str] | None = None
) -> dict[str, Any]:
    """Return a state-update dict for the rate-limit / resource-exhausted error path."""
    crisis_hits = crisis_hits or []
    base: dict[str, Any] = {
        "needs_agents": bool(crisis_hits),
        "intent": "crisis_intervention" if crisis_hits else "system_busy",
        "intent_confidence": 1.0,
        "immediate_risk_level": "high" if crisis_hits else "none",
        "risk_score": 0.75 if crisis_hits else 0.0,
        "crisis_keywords_detected": crisis_hits,
        "next_step": "cma" if crisis_hits else "none",
        "agent_reasoning": (
            "Rate limit hit with crisis keywords detected; escalating to CMA: %s" % error_str
            if crisis_hits
            else "System overloaded (Rate Limit): %s" % error_str
        ),
    }
    if crisis_hits:
        base["aika_direct_response"] = _CRISIS_HOLDING_RESPONSE
        base["response_source"] = "crisis_holding"
        base["is_fallback"] = True
        base["fallback_type"] = "rate_limit_crisis"
        base["retry_after_ms"] = 60_000
    else:
        base.update({
            "aika_direct_response": (
                "Maaf ya, saat ini aku sedang melayani banyak teman-teman lain. "
                "Boleh coba kirim pesan lagi dalam 1 menit? "
                f"Kalau kamu butuh bantuan darurat, hubungi {HOTLINE_LINE}."
            ),
            "response_source": "aika_direct",
            "is_fallback": True,
            "fallback_type": "rate_limit",
            "retry_after_ms": 60_000,
        })
    return base


def _build_model_error_fallback(
    error_str: str, crisis_hits: list[str]
) -> dict[str, Any]:
    """Return a state-update dict for generic model-error fallback paths."""
    base: dict[str, Any] = {
        "needs_agents": bool(crisis_hits),
        "intent": "crisis_intervention" if crisis_hits else "system_fallback",
        "immediate_risk_level": "high" if crisis_hits else "none",
        "crisis_keywords_detected": crisis_hits,
        "next_step": "cma" if crisis_hits else "none",
        "agent_reasoning": (
            "Error occurred and crisis keywords detected; escalating to CMA: %s" % error_str
            if crisis_hits
            else "Error occurred; using safe direct-response fallback: %s" % error_str
        ),
    }
    if not crisis_hits:
        base.update({
            "aika_direct_response": (
                "Maaf, aku lagi sempat terkendala teknis sebentar. "
                "Coba kirim ulang pesanmu ya, aku tetap di sini buat bantu kamu."
            ),
            "response_source": "aika_direct",
            "is_fallback": True,
            "fallback_type": "model_error",
            "retry_after_ms": 0,
        })
    return base


async def handle_decision_parse_failure(
    *,
    state: AikaOrchestratorState,
    db: AsyncSession,
    current_message: str,
    system_instruction: str,
    normalized_role: str,
    personal_memory_block: str,
    execution_id: Optional[str],
    token_callback: Optional[Any],
    parse_error: Optional[Exception],
    response_text: str,
) -> dict[str, Any]:
    """Apply deterministic safe fallback when decision JSON parsing fails."""
    tracker = _pkg_attr("execution_tracker", _default_tracker)
    tracker.record_decision_parse_outcome(
        execution_id=execution_id,
        initial_parse_failed=True,
        repaired=False,
    )
    crisis_hits = _detect_crisis_keywords(current_message)
    cast(dict[str, Any], state).update({
        "intent": "crisis_intervention" if crisis_hits else "casual_chat",
        "needs_agents": bool(crisis_hits),
        "next_step": "cma" if crisis_hits else "none",
        "immediate_risk_level": "high" if crisis_hits else "none",
        "crisis_keywords_detected": crisis_hits,
        "agent_reasoning": (
            "Decision JSON parse failed; crisis keywords detected, escalating to CMA."
            if crisis_hits
            else "Decision JSON parse failed; using safe direct-response fallback."
        ),
    })

    raw_decision_payload = {
        "decision_parse_error": str(parse_error),
        "raw_response_preview": (response_text or "")[:1000],
        "fallback": "crisis_escalation" if crisis_hits else "direct_response",
    }

    if not crisis_hits:
        direct_fn = _pkg_attr("_generate_direct_response", _generate_direct_response)
        try:
            direct = await direct_fn(
                state,
                system_instruction,
                normalized_role,
                personal_memory_block,
                execution_id,
                db,
                stream_callback=token_callback,
            )
            state["preferred_model"] = direct.preferred_model
            state["aika_direct_response"] = direct.response_text
            state["final_response"] = direct.response_text
            state["response_source"] = direct.response_source
            if direct.tool_calls:
                state["agents_invoked"] = ["AikaTools"]
                state["tool_calls"] = direct.tool_calls
        except Exception as direct_err:
            logger.warning(
                "Direct response generation after decision parse fallback failed: %s",
                direct_err,
            )
            fallback_msg = (
                "Maaf, aku lagi sempat terkendala teknis sebentar. "
                "Coba kirim ulang pesanmu ya, aku tetap di sini buat bantu kamu."
            )
            cast(dict[str, Any], state).update({
                "aika_direct_response": fallback_msg,
                "final_response": fallback_msg,
                "response_source": "aika_direct",
                "is_fallback": True,
                "fallback_type": "model_error",
            })

    return raw_decision_payload


async def handle_decision_node_exception(
    *,
    state: AikaOrchestratorState,
    db: AsyncSession,
    exc: Exception,
    raw_decision_payload: dict[str, Any],
    execution_id: Optional[str],
) -> None:
    """Apply fail-safe crisis/rate-limit/error fallback when decision node fails."""
    error_str = str(exc)
    error_msg = "Aika decision node failed: %s" % error_str
    logger.error(error_msg, exc_info=True)
    state.setdefault("errors", []).append(error_msg)

    crisis_hits = _detect_crisis_keywords(str(state.get("message") or ""))
    is_rate_limit = any(
        token in error_str
        for token in (
            "429",
            "RESOURCE_EXHAUSTED",
            "All Gemini models failed",
            "OpenRouter rate limit",
        )
    )

    tracker = _pkg_attr("execution_tracker", _default_tracker)
    if is_rate_limit:
        logger.warning(
            "Rate limit hit in decision node — returning graceful fallback (crisis_hits=%d).",
            len(crisis_hits),
        )
        rate_limit_fn = _pkg_attr("_build_rate_limit_fallback", _build_rate_limit_fallback)
        cast(dict[str, Any], state).update(rate_limit_fn(error_str, crisis_hits))
        if execution_id:
            tracker.complete_node(
                execution_id,
                "aika::decision",
                metrics={"fallback": "rate_limit", "crisis_hits": len(crisis_hits)},
            )
    else:
        model_err_fn = _pkg_attr("_build_model_error_fallback", _build_model_error_fallback)
        cast(dict[str, Any], state).update(model_err_fn(error_str, crisis_hits))
        if execution_id:
            tracker.fail_node(execution_id, "aika::decision", error_str)

    state.setdefault("final_response", state.get("aika_direct_response", ""))

    audit_fn = _pkg_attr("_record_decision_audit", _record_decision_audit)
    audit_id = await audit_fn(db, state, raw_decision=raw_decision_payload)
    if audit_id:
        state["decision_event_id"] = audit_id
