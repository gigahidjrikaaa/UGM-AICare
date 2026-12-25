"""LangGraph analytics and historical data API endpoints package."""
from __future__ import annotations

from fastapi import APIRouter

from .overview_executions import (
    get_analytics_overview,
    get_execution_details,
    get_execution_history,
    router as overview_executions_router,
)
from .performance_alerts import (
    get_alerts,
    get_performance_bottlenecks,
    get_performance_trends,
    resolve_alert,
    router as performance_alerts_router,
)

router = APIRouter(prefix="/api/v1/admin/langgraph", tags=["Admin - LangGraph Analytics"])
router.include_router(overview_executions_router)
router.include_router(performance_alerts_router)

__all__ = [
    "router",
    "get_analytics_overview",
    "get_execution_history",
    "get_execution_details",
    "get_performance_bottlenecks",
    "get_alerts",
    "resolve_alert",
    "get_performance_trends",
]
