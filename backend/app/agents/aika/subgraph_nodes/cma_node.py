"""CMA subgraph execution and parallel crisis fan-out node."""
from __future__ import annotations

import asyncio
import copy
import logging
import sys
from typing import Any, cast

from langchain_core.runnables import RunnableConfig
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graph_state import AikaOrchestratorState
from app.core.langfuse_config import trace_agent

from .tca_node import (
    _AsyncInvokable,
    _get_tracker,
    _merge_subgraph_state,
    execute_tca_subgraph,
)

logger = logging.getLogger(__name__)


@trace_agent("CMA_Subgraph")
async def execute_cma_subgraph(
    state: AikaOrchestratorState,
    db: AsyncSession,
) -> AikaOrchestratorState:
    """Execute the Case Management Agent (CMA) sub-graph."""
    tracker = _get_tracker()
    execution_id = state.get("execution_id")
    if execution_id:
        tracker.start_node(execution_id, "aika::cma", "aika")

    try:
        from app.agents.cma.cma_graph import get_cma_graph

        cma_graph = cast(_AsyncInvokable, get_cma_graph())
        cma_result = cast(
            dict[str, Any],
            await cma_graph.ainvoke(
                cast(dict[str, Any], state), config={"configurable": {"db": db}}
            ),
        )

        _merge_subgraph_state(state, cma_result, "CMA")
        state.setdefault("agents_invoked", []).append("CMA")
        state.setdefault("execution_path", []).append("cma_subgraph")

        if execution_id:
            tracker.complete_node(
                execution_id,
                "aika::cma",
                metrics={
                    "case_created": cma_result.get("case_created", False),
                    "case_id": str(cma_result.get("case_id")) if cma_result.get("case_id") else None,
                },
            )

        logger.info(
            "CMA completed: case_id=%s, case_created=%s",
            cma_result.get("case_id"),
            cma_result.get("case_created"),
        )

    except Exception as exc:
        error_msg = "CMA subgraph failed: %s" % exc
        logger.error(error_msg, exc_info=True)
        state.setdefault("errors", []).append(error_msg)
        if execution_id:
            tracker.fail_node(execution_id, "aika::cma", str(exc))

    return state


@trace_agent("ParallelCrisis")
async def parallel_crisis_node(
    state: AikaOrchestratorState,
    config: RunnableConfig,
) -> AikaOrchestratorState:
    """Fan-out node: run TCA and CMA concurrently for high/critical risk."""
    tracker = _get_tracker()
    execution_id = state.get("execution_id")
    if execution_id:
        tracker.start_node(execution_id, "aika::parallel_crisis", "aika")

    try:
        logger.warning(
            "Parallel Crisis: launching TCA || CMA (risk=%s, keywords=%s)",
            state.get("immediate_risk_level"),
            state.get("crisis_keywords_detected"),
        )

        from app.database import AsyncSessionLocal

        def _branch_input() -> dict[str, Any]:
            branch = cast(dict[str, Any], state).copy()
            for ctx_key in ("tca_context", "cma_context"):
                branch[ctx_key] = copy.deepcopy(state.get(ctx_key) or {})
            return branch

        tca_input = _branch_input()
        cma_input = _branch_input()
        tca_input["parallel_crisis_mode"] = True

        pkg = sys.modules.get(__package__) if __package__ else None
        tca_fn = getattr(pkg, "execute_tca_subgraph", execute_tca_subgraph) if pkg else execute_tca_subgraph
        cma_fn = getattr(pkg, "execute_cma_subgraph", execute_cma_subgraph) if pkg else execute_cma_subgraph

        async def _run_tca() -> AikaOrchestratorState:
            async with AsyncSessionLocal() as tca_db:
                branch_config = {
                    **config,
                    "configurable": {**config.get("configurable", {}), "db": tca_db},
                }
                return await tca_fn(cast(AikaOrchestratorState, tca_input), branch_config)

        async def _run_cma() -> AikaOrchestratorState:
            async with AsyncSessionLocal() as cma_db:
                return await cma_fn(cast(AikaOrchestratorState, cma_input), cma_db)

        tca_result, cma_result = await asyncio.gather(
            _run_tca(),
            _run_cma(),
            return_exceptions=True,
        )

        _merge_subgraph_state(state, tca_result, "TCA")
        _merge_subgraph_state(state, cma_result, "CMA")

        state.setdefault("execution_path", []).append("parallel_crisis")

        if execution_id:
            tracker.complete_node(
                execution_id,
                "aika::parallel_crisis",
                metrics={
                    "tca_success": not isinstance(tca_result, Exception),
                    "cma_success": not isinstance(cma_result, Exception),
                    "case_created": state.get("cma_context", {}).get("case_created", False),
                    "plan_created": state.get("tca_context", {}).get("should_intervene", False),
                },
            )

        logger.warning(
            "Parallel Crisis complete: case_created=%s, plan_created=%s",
            state.get("cma_context", {}).get("case_created"),
            state.get("tca_context", {}).get("should_intervene"),
        )

    except Exception as exc:
        error_msg = "Parallel crisis node failed: %s" % exc
        logger.error(error_msg, exc_info=True)
        state.setdefault("errors", []).append(error_msg)
        if execution_id:
            tracker.fail_node(execution_id, "aika::parallel_crisis", str(exc))

    return state
