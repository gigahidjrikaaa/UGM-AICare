"""LangGraph performance bottlenecks, alerts, and trend endpoints."""
from __future__ import annotations

from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import and_, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.execution_tracker import execution_tracker
from app.database import get_async_db
from app.dependencies import get_admin_user
from app.models import (
    LangGraphAlert,
    LangGraphExecution,
    LangGraphNodeExecution,
    LangGraphPerformanceMetric,
)

router = APIRouter()


@router.get("/performance/bottlenecks")
async def get_performance_bottlenecks(
    days: int = Query(7, description="Number of days to analyze", ge=1, le=90),
    limit: int = Query(10, description="Number of bottlenecks to return", ge=1, le=50),
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
):
    """Identify performance bottlenecks in node executions."""
    try:
        cutoff_date = datetime.now() - timedelta(days=days)
        bottlenecks_result = await db.execute(
            select(
                LangGraphNodeExecution.node_id,
                LangGraphNodeExecution.agent_id,
                func.count(LangGraphNodeExecution.id).label("execution_count"),
                func.avg(LangGraphNodeExecution.execution_time_ms).label("avg_time_ms"),
                func.max(LangGraphNodeExecution.execution_time_ms).label("max_time_ms"),
                func.min(LangGraphNodeExecution.execution_time_ms).label("min_time_ms"),
            )
            .join(
                LangGraphExecution,
                LangGraphNodeExecution.execution_id == LangGraphExecution.execution_id,
            )
            .where(
                and_(
                    LangGraphExecution.started_at >= cutoff_date,
                    LangGraphNodeExecution.execution_time_ms.isnot(None),
                )
            )
            .group_by(LangGraphNodeExecution.node_id, LangGraphNodeExecution.agent_id)
            .order_by(desc(func.avg(LangGraphNodeExecution.execution_time_ms)))
            .limit(limit)
        )

        bottlenecks = [
            {
                "node_id": row.node_id,
                "agent_id": row.agent_id,
                "execution_count": row.execution_count,
                "average_time_ms": round(float(row.avg_time_ms), 2),
                "max_time_ms": float(row.max_time_ms),
                "min_time_ms": float(row.min_time_ms),
                "performance_impact": (
                    "high"
                    if row.avg_time_ms > 10000
                    else "medium"
                    if row.avg_time_ms > 5000
                    else "low"
                ),
            }
            for row in bottlenecks_result.all()
        ]

        return {
            "success": True,
            "data": {
                "period_days": days,
                "bottlenecks": bottlenecks,
                "analysis_date": datetime.now().isoformat(),
            },
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Bottlenecks analysis error: {str(exc)}")


@router.get("/alerts")
async def get_alerts(
    limit: int = Query(50, description="Number of alerts to return", ge=1, le=200),
    severity: Optional[str] = Query(None, description="Filter by alert severity"),
    alert_type: Optional[str] = Query(None, description="Filter by alert type"),
    status: Optional[str] = Query(None, description="Filter by alert status (active, resolved)"),
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
):
    """Get recent alerts with filtering."""
    try:
        if not any([severity, alert_type, status]):
            alerts = await execution_tracker.get_recent_alerts(limit)
            return {
                "success": True,
                "data": alerts,
                "generated_at": datetime.now().isoformat(),
            }

        query = select(LangGraphAlert).order_by(desc(LangGraphAlert.created_at))
        if severity:
            query = query.where(LangGraphAlert.severity == severity)
        if alert_type:
            query = query.where(LangGraphAlert.alert_type == alert_type)
        if status:
            query = query.where(LangGraphAlert.status == status)

        query = query.limit(limit)
        alerts = (await db.execute(query)).scalars().all()

        alert_data = []
        for alert in alerts:
            resolved_at_val = alert.resolved_at
            resolved_at_iso = (
                resolved_at_val.isoformat() if isinstance(resolved_at_val, datetime) else None
            )
            alert_data.append(
                {
                    "id": alert.id,
                    "execution_id": alert.execution_id,
                    "alert_type": alert.alert_type,
                    "severity": alert.severity,
                    "title": alert.title,
                    "message": alert.message,
                    "created_at": alert.created_at.isoformat(),
                    "resolved_at": resolved_at_iso,
                    "status": alert.status,
                    "threshold_value": alert.threshold_value,
                    "actual_value": alert.actual_value,
                    "metric_name": alert.metric_name,
                    "affected_nodes": alert.affected_nodes,
                }
            )

        return {
            "success": True,
            "data": alert_data,
            "filters_applied": {
                "severity": severity,
                "alert_type": alert_type,
                "status": status,
                "limit": limit,
            },
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Alerts error: {str(exc)}")


@router.post("/alerts/{alert_id}/resolve")
async def resolve_alert(
    alert_id: int,
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
):
    """Mark an alert as resolved."""
    try:
        result = await db.execute(select(LangGraphAlert).where(LangGraphAlert.id == alert_id))
        alert = result.scalar_one_or_none()
        if not alert:
            raise HTTPException(status_code=404, detail="Alert not found")

        if alert.status == "resolved":
            return {"success": True, "message": "Alert already resolved"}

        alert.status = "resolved"
        alert.resolved_at = datetime.now()
        await db.commit()

        resolved_at_val = alert.resolved_at
        resolved_at_iso = (
            resolved_at_val.isoformat() if isinstance(resolved_at_val, datetime) else None
        )
        return {
            "success": True,
            "message": "Alert resolved successfully",
            "alert_id": alert_id,
            "resolved_at": resolved_at_iso,
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Resolve alert error: {str(exc)}")


@router.get("/metrics/trends")
async def get_performance_trends(
    days: int = Query(30, description="Number of days to analyze", ge=1, le=365),
    metric_name: str = Query("execution_time_ms", description="Metric to analyze"),
    granularity: str = Query("daily", description="Trend granularity (hourly, daily, weekly)"),
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
):
    """Get performance trends over time."""
    try:
        cutoff_date = datetime.now() - timedelta(days=days)
        if granularity == "hourly":
            date_trunc = func.date_trunc("hour", LangGraphPerformanceMetric.recorded_at)
        elif granularity == "weekly":
            date_trunc = func.date_trunc("week", LangGraphPerformanceMetric.recorded_at)
        else:
            date_trunc = func.date_trunc("day", LangGraphPerformanceMetric.recorded_at)

        trends_result = await db.execute(
            select(
                date_trunc.label("period"),
                func.avg(LangGraphPerformanceMetric.metric_value).label("avg_value"),
                func.max(LangGraphPerformanceMetric.metric_value).label("max_value"),
                func.min(LangGraphPerformanceMetric.metric_value).label("min_value"),
                func.count(LangGraphPerformanceMetric.id).label("data_points"),
            )
            .where(
                and_(
                    LangGraphPerformanceMetric.recorded_at >= cutoff_date,
                    LangGraphPerformanceMetric.metric_name == metric_name,
                )
            )
            .group_by(date_trunc)
            .order_by(date_trunc)
        )

        trends = [
            {
                "period": row.period.isoformat(),
                "average_value": round(float(row.avg_value), 2),
                "max_value": float(row.max_value),
                "min_value": float(row.min_value),
                "data_points": row.data_points,
            }
            for row in trends_result.all()
        ]

        return {
            "success": True,
            "data": {
                "metric_name": metric_name,
                "granularity": granularity,
                "period_days": days,
                "trends": trends,
                "analysis_date": datetime.now().isoformat(),
            },
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Trends analysis error: {str(exc)}")
