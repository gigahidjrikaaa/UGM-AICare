"""Shared models, constants, and DB row helpers for execution tracking."""
from __future__ import annotations

from datetime import datetime
from typing import Dict, Optional

from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.schemas.enhanced_agents import (
    EdgeExecutionState,
    EdgeType,
    GraphExecutionState,
    NodeExecutionState,
    NodeExecutionStatus,
)
from app.models import (
    LangGraphAlert,
    LangGraphEdgeExecution,
    LangGraphExecution,
    LangGraphNodeExecution,
    LangGraphPerformanceMetric,
)

DEFAULT_ALERT_THRESHOLDS: Dict[str, float] = {
    "execution_time_warning_ms": 30000,  # 30 seconds
    "execution_time_critical_ms": 120000,  # 2 minutes
    "failure_rate_warning": 0.1,  # 10%
    "failure_rate_critical": 0.25,  # 25%
    "decision_parse_failure_warning_percent": 5.0,
    "decision_parse_failure_critical_percent": 15.0,
    "decision_parse_failure_min_samples": 20,
}

DECISION_PARSE_ALERT_COOLDOWN_S: int = 900  # 15 minutes


async def _ensure_langgraph_execution_row(
    db: AsyncSession,
    *,
    execution_id: str,
    graph_name: Optional[str],
    agent_name: Optional[str],
    agent_run_id: Optional[int],
    started_at: Optional[datetime],
    input_data: Optional[Dict],
) -> None:
    """Ensure parent `langgraph_executions` row exists.

    Persistence happens via background tasks. In practice, a node can be persisted
    before the execution-start task commits, which would violate the FK from
    `langgraph_node_executions.execution_id` to `langgraph_executions.execution_id`.

    This helper removes that race by creating the execution row on-demand atomically.
    """
    stmt = insert(LangGraphExecution).values(
        execution_id=execution_id,
        agent_run_id=agent_run_id,
        graph_name=graph_name,
        started_at=started_at or datetime.now(),
        status="running",
        input_data=input_data,
        execution_context={"agent_name": agent_name} if agent_name else None,
    ).on_conflict_do_nothing(index_elements=["execution_id"])

    await db.execute(stmt)
    await db.flush()


__all__ = [
    "DEFAULT_ALERT_THRESHOLDS",
    "DECISION_PARSE_ALERT_COOLDOWN_S",
    "EdgeExecutionState",
    "EdgeType",
    "GraphExecutionState",
    "LangGraphAlert",
    "LangGraphEdgeExecution",
    "LangGraphExecution",
    "LangGraphNodeExecution",
    "LangGraphPerformanceMetric",
    "NodeExecutionState",
    "NodeExecutionStatus",
    "_ensure_langgraph_execution_row",
]
