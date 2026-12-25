"""IA subgraph execution node and legacy STA subgraph node."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Any, cast

from langchain_core.runnables import RunnableConfig
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graph_state import AikaOrchestratorState, IAState
from app.core.langfuse_config import trace_agent

from .tca_node import _AsyncInvokable, _get_tracker, _merge_subgraph_state

logger = logging.getLogger(__name__)


async def execute_ia_subgraph(
    state: AikaOrchestratorState,
    config: RunnableConfig,
) -> AikaOrchestratorState:
    """Execute the Insights Agent (IA) sub-graph and format the report."""
    db: AsyncSession = config["configurable"]["db"]
    tracker = _get_tracker()
    execution_id = state.get("execution_id")
    if execution_id:
        tracker.start_node(execution_id, "aika::ia", "aika")

    try:
        from app.agents.ia.ia_graph import get_ia_graph

        ia_graph = cast(_AsyncInvokable, get_ia_graph())

        now = datetime.utcnow()
        ia_input: IAState = {
            "question_id": state.get("ia_context", {}).get("question_id") or "crisis_trend",
            "start_date": state.get("ia_context", {}).get("start_date") or (now - timedelta(days=30)),
            "end_date": state.get("ia_context", {}).get("end_date") or now,
            "user_hash": state.get("user_hash") or "user_%s" % state.get("user_id", "unknown"),
        }
        ia_result = cast(
            dict[str, Any],
            await ia_graph.ainvoke(ia_input, config={"configurable": {"db": db}}),
        )

        if ia_result.get("interpretation"):
            report_parts = [
                "**Summary:** %s" % ia_result.get("summary", ""),
                "\n\n**Interpretation:** %s" % ia_result.get("interpretation", ""),
            ]
            if ia_result.get("pdf_url"):
                report_parts.append("\n\n[Download PDF Report](%s)" % ia_result["pdf_url"])
            ia_result["ia_report"] = "".join(report_parts)

        _merge_subgraph_state(state, ia_result, "IA")
        state.setdefault("agents_invoked", []).append("IA")
        state.setdefault("execution_path", []).append("ia_subgraph")

        if execution_id:
            tracker.complete_node(
                execution_id,
                "aika::ia",
                metrics={
                    "report_generated": bool(ia_result.get("ia_report")),
                    "query_type": ia_result.get("query_type"),
                },
            )

        logger.info("IA completed: report_generated=%s", bool(ia_result.get("ia_report")))

    except Exception as exc:
        error_msg = "IA subgraph failed: %s" % exc
        logger.error(error_msg, exc_info=True)
        state.setdefault("errors", []).append(error_msg)
        if execution_id:
            tracker.fail_node(execution_id, "aika::ia", str(exc))

    return state


@trace_agent("STA_Subgraph")
async def execute_sta_subgraph(
    state: AikaOrchestratorState,
    db: AsyncSession,
) -> AikaOrchestratorState:
    """Execute the Safety Triage Agent (STA) sub-graph (legacy/manual path)."""
    tracker = _get_tracker()
    execution_id = state.get("execution_id")
    if execution_id:
        tracker.start_node(execution_id, "aika::sta", "aika")

    try:
        from app.agents.sta.sta_graph import create_sta_graph

        sta_graph = cast(_AsyncInvokable, create_sta_graph(db))
        sta_result = cast(dict[str, Any], await sta_graph.ainvoke(cast(dict[str, Any], state)))

        cast(dict[str, Any], state).update(sta_result)
        state.setdefault("agents_invoked", []).append("STA")
        state.setdefault("execution_path", []).append("sta_subgraph")

        if execution_id:
            tracker.complete_node(
                execution_id,
                "aika::sta",
                metrics={
                    "severity": sta_result.get("severity", "unknown"),
                    "next_step": sta_result.get("next_step", "unknown"),
                },
            )

        logger.info(
            "STA completed: severity=%s, next_step=%s",
            sta_result.get("severity"),
            sta_result.get("next_step"),
        )

    except Exception as exc:
        error_msg = "STA subgraph failed: %s" % exc
        logger.error(error_msg, exc_info=True)
        state.setdefault("errors", []).append(error_msg)
        state.setdefault("sta_context", {})["next_step"] = "end"
        if execution_id:
            tracker.fail_node(execution_id, "aika::sta", str(exc))

    return state
