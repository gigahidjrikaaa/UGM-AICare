"""SSE serialization, agent-event emission, and activity/metadata builders."""
from __future__ import annotations

import json
import logging
import sys
from datetime import datetime
from typing import Any, Dict

from app.core.events import AgentEvent, emit_agent_event as _default_emit_agent_event
from app.domains.mental_health.models import AgentNameEnum

logger = logging.getLogger(__name__)


def pkg_attr(name: str, default: Any) -> Any:
    """Resolve a symbol dynamically from the `aika_stream` package namespace."""
    pkg = sys.modules.get(__package__) if __package__ else None
    return getattr(pkg, name, default) if pkg is not None else default


def sse_event(payload: Dict[str, Any]) -> str:
    """Encode a JSON payload as a Server-Sent Events frame."""
    return f"data: {json.dumps(payload)}\n\n"


async def emit_run_started_event(
    *,
    user_hash: str,
    session_id: str,
    execution_id: str,
    request_id: str | None,
) -> None:
    """Persist a single run_started event for DB trace correlation."""
    emit_fn = pkg_attr("emit_agent_event", _default_emit_agent_event)
    try:
        await emit_fn(
            AgentEvent(
                agent=AgentNameEnum.AIKA,
                step="run_started",
                payload={
                    "user_hash": user_hash,
                    "session_id": session_id,
                    "intent": "aika_stream",
                    "resource_id": execution_id,
                    "trace_id": request_id,
                },
                ts=datetime.utcnow(),
            )
        )
    except Exception as exc:
        logger.warning(f"Failed to persist run_started event: {exc}")


async def emit_node_started_event(
    *,
    node_name: str,
    user_hash: str,
    session_id: str,
    execution_id: str,
    request_id: str | None,
) -> None:
    """Persist a node_started event (best-effort)."""
    emit_fn = pkg_attr("emit_agent_event", _default_emit_agent_event)
    try:
        await emit_fn(
            AgentEvent(
                agent=AgentNameEnum.AIKA,
                step=f"node_started::{node_name}",
                payload={
                    "user_hash": user_hash,
                    "session_id": session_id,
                    "resource_id": execution_id,
                    "trace_id": request_id,
                },
                ts=datetime.utcnow(),
            )
        )
    except Exception:
        pass


async def emit_run_completed_event(
    *,
    user_hash: str,
    session_id: str,
    execution_id: str | None,
    request_id: str | None,
    processing_time_ms: float,
    outcome: str,
) -> None:
    """Persist a run_completed event with latency and outcome (best-effort)."""
    emit_fn = pkg_attr("emit_agent_event", _default_emit_agent_event)
    try:
        await emit_fn(
            AgentEvent(
                agent=AgentNameEnum.AIKA,
                step="run_completed",
                payload={
                    "user_hash": user_hash,
                    "session_id": session_id,
                    "resource_id": execution_id,
                    "trace_id": request_id,
                    "latency_ms": int(processing_time_ms),
                    "outcome": outcome,
                },
                ts=datetime.utcnow(),
            )
        )
    except Exception:
        pass


def extract_tools_used(result: Dict[str, Any]) -> list[str]:
    """Extract deduplicated tool names from conversation_history in graph state."""
    tools_used: list[str] = []
    try:
        conversation_history = result.get("conversation_history") or []
        if isinstance(conversation_history, list):
            for item in conversation_history:
                if not isinstance(item, dict):
                    continue
                tool_calls = item.get("tool_calls")
                if isinstance(tool_calls, list):
                    for call in tool_calls:
                        if isinstance(call, dict) and isinstance(call.get("tool_name"), str):
                            tools_used.append(call["tool_name"])
        return list(dict.fromkeys(tools_used))
    except Exception:
        return []


def build_agent_activity(result: Dict[str, Any], processing_time_ms: float) -> Dict[str, Any]:
    """Build the agent_activity SSE payload from accumulated graph state."""
    agent_activity: Dict[str, Any] = {
        "execution_path": result.get("execution_path", []),
        "agents_invoked": result.get("agents_invoked", []),
        "intent": result.get("intent", "unknown"),
        "intent_confidence": result.get("intent_confidence", 0.0),
        "needs_agents": result.get("needs_agents", False),
        "agent_reasoning": result.get("agent_reasoning", ""),
        "response_source": result.get("response_source", "unknown"),
        "processing_time_ms": processing_time_ms,
    }

    sta_ra = result.get("sta_risk_assessment")
    risk_level = sta_ra.get("risk_level") if isinstance(sta_ra, dict) else None
    risk_score = sta_ra.get("risk_score") if isinstance(sta_ra, dict) else None

    if not risk_level:
        risk_level = result.get("severity")
    if risk_level is not None:
        agent_activity["risk_level"] = risk_level

    if risk_score is None:
        risk_score = result.get("risk_score")
    if risk_score is not None:
        agent_activity["risk_score"] = risk_score

    return agent_activity


def build_complete_metadata(
    *,
    result: Dict[str, Any],
    session_id: str,
    execution_id: str | None,
    request_id: str | None,
    user_role: Any,
    processing_time_ms: float,
    prompt_id: str,
    llm_stats: Any,
    tools_used: list[str],
) -> Dict[str, Any]:
    """Build the final metadata dictionary for the `complete` SSE event."""
    cma_ctx = result.get("cma_context") if isinstance(result.get("cma_context"), dict) else {}
    sta_ra = result.get("sta_risk_assessment")
    metadata: Dict[str, Any] = {
        "session_id": session_id,
        "execution_id": execution_id,
        "request_id": request_id,
        "user_role": user_role,
        "intent": result.get("intent", "unknown"),
        "agents_invoked": result.get("agents_invoked", []),
        "actions_taken": result.get("actions_taken", []),
        "response_source": result.get("response_source", "unknown"),
        "processing_time_ms": processing_time_ms,
        "risk_level": sta_ra.get("risk_level") if isinstance(sta_ra, dict) else None,
        "risk_score": sta_ra.get("risk_score") if isinstance(sta_ra, dict) else None,
        "risk_assessment": sta_ra,
        "escalation_triggered": bool(result.get("escalation_triggered", False)),
        "case_id": cma_ctx.get("case_id") or result.get("case_id"),
        "case_created": bool(cma_ctx.get("case_created", False)),
        "activity_logs": result.get("activity_logs"),
        "llm_prompt_id": prompt_id,
        "llm_request_count": llm_stats.total_requests,
        "llm_requests_by_model": llm_stats.requests_by_model,
        "tools_used": tools_used,
        "is_fallback": result.get("is_fallback", False),
        "fallback_type": result.get("fallback_type"),
        "retry_after_ms": result.get("retry_after_ms", 0),
    }
    if not metadata.get("risk_level"):
        metadata["risk_level"] = result.get("severity")
    if metadata.get("risk_score") is None:
        metadata["risk_score"] = result.get("risk_score")
    return metadata
