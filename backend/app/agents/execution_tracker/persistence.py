"""Database persistence mixin for ExecutionStateTracker."""
from __future__ import annotations

import asyncio
import sys
from datetime import datetime
from typing import Any, Callable, Dict, Optional, Set

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import AsyncSessionLocal
from app.domains.mental_health.schemas.enhanced_agents import GraphExecutionState

from .models import (
    LangGraphAlert,
    LangGraphEdgeExecution,
    LangGraphExecution,
    LangGraphNodeExecution,
    LangGraphPerformanceMetric,
    _ensure_langgraph_execution_row,
)


def _get_session_factory() -> Any:
    pkg = sys.modules.get(__package__) if __package__ else None
    if pkg is not None and hasattr(pkg, "AsyncSessionLocal"):
        return getattr(pkg, "AsyncSessionLocal")
    return AsyncSessionLocal


class ExecutionPersistenceMixin:
    """Database persistence helpers for executions, nodes, edges, metrics, and alerts."""

    _active_executions: Dict[str, GraphExecutionState]
    _subscribers: Set[Callable]

    def _fire_task(self, coro) -> asyncio.Task:
        raise NotImplementedError

    async def _ensure_parent_row(
        self,
        db: AsyncSession,
        execution_id: str,
        input_data: Optional[Dict] = None,
    ) -> None:
        state = self._active_executions.get(execution_id)
        agent_name = (
            str(state.metrics.get("agent_name"))
            if state and isinstance(state.metrics, dict) and state.metrics.get("agent_name")
            else None
        )
        await _ensure_langgraph_execution_row(
            db,
            execution_id=execution_id,
            graph_name=(state.graph_id if state else None),
            agent_name=agent_name,
            agent_run_id=None,
            started_at=(state.started_at if state else None),
            input_data=input_data,
        )

    async def _persist_execution_start(
        self,
        execution_id: str,
        graph_name: str,
        agent_name: str,
        agent_run_id: Optional[int],
        input_data: Optional[Dict],
    ) -> None:
        """Persist execution start to database."""
        try:
            async with _get_session_factory()() as db:
                db_execution = LangGraphExecution(
                    execution_id=execution_id,
                    agent_run_id=agent_run_id,
                    graph_name=graph_name,
                    started_at=datetime.now(),
                    status="running",
                    input_data=input_data,
                    execution_context={"agent_name": agent_name},
                )
                db.add(db_execution)
                await db.commit()
        except Exception as e:
            print(f"Error persisting execution start: {e}")

    async def _persist_execution_completion(
        self,
        execution_id: str,
        success: bool,
        error: Optional[str] = None,
        output_data: Optional[Dict] = None,
    ) -> None:
        """Persist execution completion to database."""
        try:
            async with _get_session_factory()() as db:
                result = await db.execute(
                    select(LangGraphExecution).where(LangGraphExecution.execution_id == execution_id)
                )
                db_execution = result.scalar_one_or_none()
                if db_execution:
                    db_execution.status = "completed" if success else "failed"
                    db_execution.completed_at = datetime.now()
                    db_execution.error_message = error
                    db_execution.output_data = output_data
                    if db_execution.started_at:
                        db_execution.total_execution_time_ms = (
                            db_execution.completed_at - db_execution.started_at
                        ).total_seconds() * 1000
                    await db.commit()
        except Exception as e:
            print(f"Error persisting execution completion: {e}")

    async def _persist_node_execution(
        self,
        execution_id: str,
        node_id: str,
        status: str,
        agent_id: Optional[str] = None,
        input_data: Optional[Dict] = None,
        output_data: Optional[Dict] = None,
        error_message: Optional[str] = None,
        execution_time_ms: Optional[float] = None,
        node_type: Optional[str] = None,
        retry_count: int = 0,
    ) -> None:
        """Persist node execution to database."""
        try:
            async with _get_session_factory()() as db:
                await self._ensure_parent_row(
                    db, execution_id, input_data=input_data if status == "running" else None
                )
                db_node = LangGraphNodeExecution(
                    execution_id=execution_id,
                    node_id=node_id,
                    agent_id=agent_id,
                    status=status,
                    started_at=datetime.now() if status == "running" else None,
                    completed_at=datetime.now() if status in ["completed", "failed"] else None,
                    execution_time_ms=execution_time_ms,
                    input_data=input_data,
                    output_data=output_data,
                    error_message=error_message,
                    node_type=node_type,
                    retry_count=retry_count,
                )
                db.add(db_node)
                await db.commit()
        except Exception as e:
            print(f"Error persisting node execution: {e}")

    async def _persist_edge_execution(
        self,
        execution_id: str,
        edge_id: str,
        source_node: str,
        target_node: str,
        edge_type: str,
        evaluation_result: Optional[bool] = None,
    ) -> None:
        """Persist edge execution to database."""
        try:
            async with _get_session_factory()() as db:
                await self._ensure_parent_row(db, execution_id)
                db_edge = LangGraphEdgeExecution(
                    execution_id=execution_id,
                    edge_id=edge_id,
                    source_node_id=source_node,
                    target_node_id=target_node,
                    edge_type=edge_type,
                    triggered_at=datetime.now(),
                    evaluation_result=evaluation_result,
                )
                db.add(db_edge)
                await db.commit()
        except Exception as e:
            print(f"Error persisting edge execution: {e}")

    async def _persist_performance_metric(
        self,
        execution_id: str,
        metric_name: str,
        metric_value: float,
        metric_unit: str,
        metric_category: str = "performance",
        node_id: Optional[str] = None,
    ) -> None:
        """Persist performance metric to database."""
        try:
            async with _get_session_factory()() as db:
                await self._ensure_parent_row(db, execution_id)
                db_metric = LangGraphPerformanceMetric(
                    execution_id=execution_id,
                    metric_name=metric_name,
                    metric_category=metric_category,
                    metric_value=metric_value,
                    metric_unit=metric_unit,
                    node_id=node_id,
                    recorded_at=datetime.now(),
                )
                db.add(db_metric)
                await db.commit()
        except Exception as e:
            print(f"Error persisting performance metric: {e}")

    async def _create_alert(
        self,
        alert_type: str,
        severity: str,
        title: str,
        message: str,
        execution_id: Optional[str] = None,
        threshold_value: Optional[float] = None,
        actual_value: Optional[float] = None,
        metric_name: Optional[str] = None,
    ) -> None:
        """Create an alert for performance issues or failures."""
        try:
            async with _get_session_factory()() as db:
                if execution_id:
                    await self._ensure_parent_row(db, execution_id)
                alert = LangGraphAlert(
                    execution_id=execution_id,
                    alert_type=alert_type,
                    severity=severity,
                    title=title,
                    message=message,
                    threshold_value=threshold_value,
                    actual_value=actual_value,
                    metric_name=metric_name,
                    created_at=datetime.now(),
                    status="active",
                )
                db.add(alert)
                await db.commit()

                payload = {
                    "alert_type": alert_type,
                    "severity": severity,
                    "title": title,
                    "message": message,
                    "execution_id": execution_id,
                }
                for callback in self._subscribers:
                    try:
                        if asyncio.iscoroutinefunction(callback):
                            self._fire_task(callback("alert_created", payload))
                        else:
                            callback("alert_created", payload)
                    except Exception as e:
                        print(f"Error notifying subscriber about alert: {e}")
        except Exception as e:
            print(f"Error creating alert: {e}")
