"""LangGraph analytics overview and execution history/detail endpoints."""
from __future__ import annotations

from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.execution_tracker import execution_tracker
from app.database import get_async_db
from app.dependencies import get_admin_user
from app.models import (
    LangGraphEdgeExecution,
    LangGraphExecution,
    LangGraphNodeExecution,
    LangGraphPerformanceMetric,
)

router = APIRouter()


@router.get("/analytics/overview")
async def get_analytics_overview(
    days: int = Query(7, description="Number of days to analyze", ge=1, le=90),
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
):
    """Get comprehensive analytics overview for the specified period."""
    try:
        analytics = await execution_tracker.get_execution_analytics(days)
        decision_parse_health = await execution_tracker.get_decision_parse_health(days)

        if not analytics:
            cutoff_date = datetime.now() - timedelta(days=days)
            total_result = await db.execute(
                select(func.count(LangGraphExecution.id)).where(
                    LangGraphExecution.started_at >= cutoff_date
                )
            )
            total_executions = total_result.scalar() or 0
            analytics = {
                "period_days": days,
                "total_executions": total_executions,
                "successful_executions": 0,
                "success_rate_percent": 0.0,
                "average_execution_time_ms": 0.0,
                "most_active_nodes": [],
            }

        return {
            "success": True,
            "data": {
                **analytics,
                "decision_parse_health": decision_parse_health,
            },
            "generated_at": datetime.now().isoformat(),
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Analytics error: {str(exc)}")


@router.get("/executions/history")
async def get_execution_history(
    limit: int = Query(50, description="Number of executions to return", ge=1, le=500),
    offset: int = Query(0, description="Number of executions to skip", ge=0),
    status: Optional[str] = Query(None, description="Filter by execution status"),
    graph_name: Optional[str] = Query(None, description="Filter by graph name"),
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
):
    """Get execution history with filtering and pagination."""
    try:
        query = select(LangGraphExecution).order_by(desc(LangGraphExecution.started_at))
        if status:
            query = query.where(LangGraphExecution.status == status)
        if graph_name:
            query = query.where(LangGraphExecution.graph_name == graph_name)

        query = query.offset(offset).limit(limit)
        result = await db.execute(query)
        executions = result.scalars().all()

        execution_data = [
            {
                "execution_id": execution.execution_id,
                "graph_name": execution.graph_name,
                "status": execution.status,
                "started_at": execution.started_at.isoformat(),
                "completed_at": (
                    execution.completed_at.isoformat() if execution.completed_at else None
                ),
                "total_execution_time_ms": execution.total_execution_time_ms,
                "total_nodes_executed": execution.total_nodes_executed,
                "failed_nodes": execution.failed_nodes,
                "success_rate": execution.success_rate,
                "agent_run_id": execution.agent_run_id,
                "error_message": execution.error_message,
            }
            for execution in executions
        ]

        return {
            "success": True,
            "data": execution_data,
            "pagination": {
                "limit": limit,
                "offset": offset,
                "returned": len(execution_data),
            },
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"History error: {str(exc)}")


@router.get("/executions/{execution_id}/details")
async def get_execution_details(
    execution_id: str,
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
):
    """Get detailed information about a specific execution."""
    try:
        execution_result = await db.execute(
            select(LangGraphExecution).where(LangGraphExecution.execution_id == execution_id)
        )
        execution = execution_result.scalar_one_or_none()
        if not execution:
            raise HTTPException(status_code=404, detail="Execution not found")

        nodes = (
            await db.execute(
                select(LangGraphNodeExecution)
                .where(LangGraphNodeExecution.execution_id == execution_id)
                .order_by(LangGraphNodeExecution.started_at)
            )
        ).scalars().all()

        edges = (
            await db.execute(
                select(LangGraphEdgeExecution)
                .where(LangGraphEdgeExecution.execution_id == execution_id)
                .order_by(LangGraphEdgeExecution.triggered_at)
            )
        ).scalars().all()

        metrics = (
            await db.execute(
                select(LangGraphPerformanceMetric)
                .where(LangGraphPerformanceMetric.execution_id == execution_id)
                .order_by(LangGraphPerformanceMetric.recorded_at)
            )
        ).scalars().all()

        return {
            "success": True,
            "data": {
                "execution": {
                    "execution_id": execution.execution_id,
                    "graph_name": execution.graph_name,
                    "status": execution.status,
                    "started_at": execution.started_at.isoformat(),
                    "completed_at": (
                        execution.completed_at.isoformat() if execution.completed_at else None
                    ),
                    "total_execution_time_ms": execution.total_execution_time_ms,
                    "input_data": execution.input_data,
                    "output_data": execution.output_data,
                    "execution_context": execution.execution_context,
                    "error_message": execution.error_message,
                },
                "nodes": [
                    {
                        "node_id": node.node_id,
                        "agent_id": node.agent_id,
                        "status": node.status,
                        "started_at": node.started_at.isoformat(),
                        "completed_at": (
                            node.completed_at.isoformat() if node.completed_at else None
                        ),
                        "execution_time_ms": node.execution_time_ms,
                        "input_data": node.input_data,
                        "output_data": node.output_data,
                        "error_message": node.error_message,
                        "custom_metrics": node.custom_metrics,
                    }
                    for node in nodes
                ],
                "edges": [
                    {
                        "edge_id": edge.edge_id,
                        "source_node_id": edge.source_node_id,
                        "target_node_id": edge.target_node_id,
                        "edge_type": edge.edge_type,
                        "triggered_at": edge.triggered_at.isoformat(),
                        "evaluation_result": edge.evaluation_result,
                        "condition_expression": edge.condition_expression,
                    }
                    for edge in edges
                ],
                "metrics": [
                    {
                        "metric_name": metric.metric_name,
                        "metric_category": metric.metric_category,
                        "metric_value": metric.metric_value,
                        "metric_unit": metric.metric_unit,
                        "recorded_at": metric.recorded_at.isoformat(),
                        "node_id": metric.node_id,
                    }
                    for metric in metrics
                ],
            },
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Details error: {str(exc)}")
