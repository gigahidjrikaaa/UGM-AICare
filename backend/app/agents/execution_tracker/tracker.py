"""Real-time state management for LangGraph execution tracking."""
from __future__ import annotations

import asyncio
from datetime import datetime
from typing import Callable, Dict, List, Optional, Set
from uuid import uuid4

from .analytics import ExecutionAnalyticsMixin
from .models import (
    DECISION_PARSE_ALERT_COOLDOWN_S,
    DEFAULT_ALERT_THRESHOLDS,
    EdgeExecutionState,
    EdgeType,
    GraphExecutionState,
    NodeExecutionState,
    NodeExecutionStatus,
)
from .persistence import ExecutionPersistenceMixin


class ExecutionStateTracker(ExecutionPersistenceMixin, ExecutionAnalyticsMixin):
    """Tracks execution state of LangGraph agents in real-time with database persistence."""

    def __init__(self) -> None:
        self._active_executions: Dict[str, GraphExecutionState] = {}
        self._execution_history: List[GraphExecutionState] = []
        self._subscribers: Set[Callable] = set()
        self._node_metrics: Dict[str, Dict[str, float]] = {}
        self._persist_to_db: bool = True
        self._alert_thresholds: Dict[str, float] = dict(DEFAULT_ALERT_THRESHOLDS)
        self._decision_parse_alert_cooldown_s: int = DECISION_PARSE_ALERT_COOLDOWN_S
        self._last_decision_parse_alert_ts: float = 0.0
        self._pending_tasks: Set[asyncio.Task] = set()

    def _fire_task(self, coro) -> asyncio.Task:
        """Safely track background tasks to ensure they complete on shutdown."""
        task = asyncio.create_task(coro)
        self._pending_tasks.add(task)
        task.add_done_callback(self._pending_tasks.discard)
        return task

    async def shutdown(self) -> None:
        """Gracefully await all pending tracking operations."""
        if self._pending_tasks:
            await asyncio.gather(*self._pending_tasks, return_exceptions=True)

    def start_execution(
        self,
        graph_id: str,
        agent_name: str,
        agent_run_id: Optional[int] = None,
        input_data: Optional[Dict] = None,
    ) -> str:
        """Start tracking a new execution with database persistence."""
        execution_id = str(uuid4())
        execution_state = GraphExecutionState(
            graph_id=graph_id,
            execution_id=execution_id,
            status=NodeExecutionStatus.RUNNING,
            started_at=datetime.now(),
            metrics={"agent_name": agent_name},
        )
        self._active_executions[execution_id] = execution_state

        if self._persist_to_db:
            self._fire_task(
                self._persist_execution_start(
                    execution_id, graph_id, agent_name, agent_run_id, input_data
                )
            )

        self._notify_subscribers("execution_started", execution_state)
        return execution_id

    def start_node(
        self,
        execution_id: str,
        node_id: str,
        agent_id: Optional[str] = None,
        input_data: Optional[Dict] = None,
        node_type: Optional[str] = None,
        retry_count: int = 0,
    ) -> None:
        """Mark a node as started with database persistence."""
        if execution_id not in self._active_executions:
            return

        execution = self._active_executions[execution_id]
        execution.current_node = node_id

        node_state = next((n for n in execution.nodes if n.node_id == node_id), None)
        if not node_state:
            node_state = NodeExecutionState(
                node_id=node_id,
                status=NodeExecutionStatus.RUNNING,
                started_at=datetime.now(),
            )
            execution.nodes.append(node_state)
        else:
            node_state.status = NodeExecutionStatus.RUNNING
            node_state.started_at = datetime.now()

        if self._persist_to_db:
            self._fire_task(
                self._persist_node_execution(
                    execution_id,
                    node_id,
                    "running",
                    agent_id,
                    input_data,
                    node_type=node_type,
                    retry_count=retry_count,
                )
            )

        self._notify_subscribers("node_started", execution)

    def complete_node(
        self,
        execution_id: str,
        node_id: str,
        metrics: Optional[Dict] = None,
        output_data: Optional[Dict] = None,
    ) -> None:
        """Mark a node as completed with database persistence."""
        if execution_id not in self._active_executions:
            return

        execution = self._active_executions[execution_id]
        for node in execution.nodes:
            if node.node_id == node_id:
                node.status = NodeExecutionStatus.COMPLETED
                node.completed_at = datetime.now()
                if node.started_at:
                    node.execution_time_ms = int((node.completed_at - node.started_at).total_seconds() * 1000)
                if metrics:
                    node.metrics.update(metrics)

                self._update_node_metrics(node_id, node.execution_time_ms or 0)

                if self._persist_to_db:
                    self._fire_task(
                        self._persist_node_execution(
                            execution_id,
                            node_id,
                            "completed",
                            None,
                            None,
                            output_data,
                            None,
                            node.execution_time_ms,
                        )
                    )
                    if node.execution_time_ms:
                        self._fire_task(
                            self._persist_performance_metric(
                                execution_id,
                                "node_execution_time",
                                node.execution_time_ms,
                                "milliseconds",
                                "performance",
                                node_id,
                            )
                        )
                        self._check_performance_thresholds(execution_id, node.execution_time_ms)
                break

        self._notify_subscribers("node_completed", execution)

    def fail_node(self, execution_id: str, node_id: str, error: str) -> None:
        """Mark a node as failed with database persistence."""
        if execution_id not in self._active_executions:
            return

        execution = self._active_executions[execution_id]
        for node in execution.nodes:
            if node.node_id == node_id:
                node.status = NodeExecutionStatus.FAILED
                node.completed_at = datetime.now()
                node.error_message = error
                if node.started_at:
                    node.execution_time_ms = int((node.completed_at - node.started_at).total_seconds() * 1000)

                if self._persist_to_db:
                    self._fire_task(
                        self._persist_node_execution(
                            execution_id,
                            node_id,
                            "failed",
                            None,
                            None,
                            None,
                            error,
                            node.execution_time_ms,
                        )
                    )
                    self._fire_task(
                        self._create_alert(
                            alert_type="error",
                            severity="high",
                            title=f"Node Execution Failed: {node_id}",
                            message=f"Node {node_id} failed with error: {error}",
                            execution_id=execution_id,
                        )
                    )
                break

        self._notify_subscribers("node_failed", execution)

    def trigger_edge(
        self,
        execution_id: str,
        edge_id: str,
        condition_result: Optional[bool] = None,
    ) -> None:
        """Mark an edge as triggered."""
        if execution_id not in self._active_executions:
            return

        execution = self._active_executions[execution_id]
        edge_state = next((e for e in execution.edges if e.edge_id == edge_id), None)
        if not edge_state:
            edge_state = EdgeExecutionState(
                edge_id=edge_id,
                source="",
                target="",
                edge_type=EdgeType.CONDITIONAL if condition_result is not None else EdgeType.NORMAL,
                triggered=True,
                evaluation_result=condition_result,
            )
            execution.edges.append(edge_state)
        else:
            edge_state.triggered = True
            edge_state.evaluation_result = condition_result

        self._notify_subscribers("edge_triggered", execution)

    def complete_execution(
        self,
        execution_id: str,
        success: bool = True,
        error: Optional[str] = None,
        output_data: Optional[Dict] = None,
    ) -> None:
        """Complete an execution."""
        if execution_id not in self._active_executions:
            return

        execution = self._active_executions[execution_id]
        execution.status = NodeExecutionStatus.COMPLETED if success else NodeExecutionStatus.FAILED
        execution.completed_at = datetime.now()
        execution.current_node = None

        self._execution_history.append(execution)
        del self._active_executions[execution_id]
        if len(self._execution_history) > 100:
            self._execution_history = self._execution_history[-100:]

        if self._persist_to_db:
            self._fire_task(
                self._persist_execution_completion(execution_id, success, error, output_data)
            )

        self._notify_subscribers("execution_completed", execution)

    def get_active_executions(self) -> List[GraphExecutionState]:
        """Get all active executions."""
        return list(self._active_executions.values())

    def get_execution_history(self, limit: int = 20) -> List[GraphExecutionState]:
        """Get recent execution history."""
        return self._execution_history[-limit:]

    def get_node_metrics(self) -> Dict[str, Dict[str, float]]:
        """Get aggregated node performance metrics."""
        return self._node_metrics.copy()

    def subscribe(self, callback: Callable) -> None:
        """Subscribe to execution state changes."""
        self._subscribers.add(callback)

    def unsubscribe(self, callback: Callable) -> None:
        """Unsubscribe from execution state changes."""
        self._subscribers.discard(callback)

    def _update_node_metrics(self, node_id: str, execution_time_ms: int) -> None:
        """Update aggregated metrics for a node."""
        if node_id not in self._node_metrics:
            self._node_metrics[node_id] = {
                "total_executions": 0,
                "total_time_ms": 0,
                "avg_time_ms": 0,
                "min_time_ms": float("inf"),
                "max_time_ms": 0,
            }

        metrics = self._node_metrics[node_id]
        metrics["total_executions"] += 1
        metrics["total_time_ms"] += execution_time_ms
        metrics["avg_time_ms"] = metrics["total_time_ms"] / metrics["total_executions"]
        metrics["min_time_ms"] = min(metrics["min_time_ms"], execution_time_ms)
        metrics["max_time_ms"] = max(metrics["max_time_ms"], execution_time_ms)

    def _notify_subscribers(self, event_type: str, execution: GraphExecutionState) -> None:
        """Notify all subscribers of state changes."""
        for callback in self._subscribers:
            try:
                if asyncio.iscoroutinefunction(callback):
                    self._fire_task(callback(event_type, execution))
                else:
                    callback(event_type, execution)
            except Exception as e:
                print(f"Error notifying subscriber: {e}")


execution_tracker = ExecutionStateTracker()
