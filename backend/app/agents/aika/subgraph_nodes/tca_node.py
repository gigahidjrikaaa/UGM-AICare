"""TCA subgraph execution node and shared subgraph state-merge helpers."""
from __future__ import annotations

import logging
import sys
from typing import Any, Protocol, cast

from langchain_core.runnables import RunnableConfig
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.execution_tracker import execution_tracker as _default_tracker
from app.agents.graph_state import AikaOrchestratorState
from app.core.langfuse_config import trace_agent

logger = logging.getLogger(__name__)


class _AsyncInvokable(Protocol):
    """Minimal interface for LangGraph compiled sub-graphs."""

    async def ainvoke(self, input: Any, *args: Any, **kwargs: Any) -> Any: ...


_STATE_BOOKKEEPING_KEYS: frozenset[str] = frozenset(
    {"agents_invoked", "execution_path", "errors"}
)


def _get_tracker() -> Any:
    pkg = sys.modules.get(__package__) if __package__ else None
    if pkg is not None and hasattr(pkg, "execution_tracker"):
        return getattr(pkg, "execution_tracker")
    return _default_tracker


def _build_tca_direct_response(state: AikaOrchestratorState) -> str:
    """Build the warm holding response for the TCA-only (moderate-risk) path."""
    plan_id = state.get("tca_context", {}).get("intervention_plan_id")
    intent = state.get("sta_context", {}).get("intent", "emotional_support")

    plan_mention = (
        "Aku sudah buatkan rencana dukungan yang disesuaikan buat kamu — "
        "cek di sidebar ya! "
        if plan_id
        else ""
    )

    if state.get("tca_context", {}).get("should_intervene"):
        return (
            "Makasih banget udah mau cerita ke aku. "
            "Aku dengerin dan peduli sama kamu. "
            f"{plan_mention}"
            "Perasaanmu itu valid, dan kita bisa hadapin ini bareng. \U0001f499"
        )
    if intent == "appointment_scheduling":
        return (
            "Aku di sini dan siap bantu. "
            "Kalau kamu mau lanjut cerita atau butuh dukungan lebih, bilang aja ya."
        )
    return (
        "Aku dengar kamu. "
        "Perasaan itu wajar banget — kamu nggak harus hadapin ini sendiri. "
        "Cerita lebih kalau mau, aku di sini."
    )


def _merge_subgraph_state(
    state: AikaOrchestratorState,
    result: Any,
    label: str,
) -> None:
    """Merge a sub-graph result into the orchestrator state."""
    if isinstance(result, Exception):
        logger.error("%s subgraph failed: %s", label, result, exc_info=True)
        state.setdefault("errors", []).append("%s subgraph failure: %s" % (label, result))
        return

    result_dict = cast(dict[str, Any], result)
    target = cast(dict[str, Any], state)
    for key, val in result_dict.items():
        if key in _STATE_BOOKKEEPING_KEYS or val is None:
            continue
        target[key] = val
    state.setdefault("agents_invoked", []).extend(result_dict.get("agents_invoked", []))


@trace_agent("TCA_Subgraph")
async def execute_tca_subgraph(
    state: AikaOrchestratorState,
    config: RunnableConfig,
) -> AikaOrchestratorState:
    """Execute the Therapeutic Coach Agent (TCA) sub-graph."""
    db: AsyncSession = config["configurable"]["db"]
    tracker = _get_tracker()
    execution_id = state.get("execution_id")
    if execution_id:
        tracker.start_node(execution_id, "aika::tca", "aika")

    try:
        from app.agents.tca.tca_graph import get_tca_graph

        tca_graph = cast(_AsyncInvokable, get_tca_graph())
        tca_result = cast(
            dict[str, Any],
            await tca_graph.ainvoke(
                cast(dict[str, Any], state), config={"configurable": {"db": db}}
            ),
        )

        _merge_subgraph_state(state, tca_result, "TCA")
        state.setdefault("agents_invoked", []).append("TCA")
        state.setdefault("execution_path", []).append("tca_subgraph")

        if not state.get("aika_direct_response"):
            response = _build_tca_direct_response(state)
            state["aika_direct_response"] = response
            state["final_response"] = response
            state["response_source"] = "agents"

        if execution_id:
            tracker.complete_node(
                execution_id,
                "aika::tca",
                metrics={
                    "should_intervene": tca_result.get("should_intervene", False),
                    "plan_id": tca_result.get("intervention_plan_id"),
                },
            )

        logger.info(
            "TCA completed: should_intervene=%s, plan_id=%s",
            tca_result.get("should_intervene"),
            tca_result.get("intervention_plan_id"),
        )

    except Exception as exc:
        error_msg = "TCA subgraph failed: %s" % exc
        logger.error(error_msg, exc_info=True)
        state.setdefault("errors", []).append(error_msg)
        if execution_id:
            tracker.fail_node(execution_id, "aika::tca", str(exc))

    return state
