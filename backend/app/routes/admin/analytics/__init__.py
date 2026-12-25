"""Admin analytics API endpoints."""
from __future__ import annotations

from fastapi import APIRouter

from .helpers import anonymize_user_id, calculate_engagement_score
from .interventions import (
    get_cbt_module_usage,
    get_intervention_analytics,
    get_user_progress_summary,
    router as interventions_router,
)
from .retention import (
    get_active_users_summary,
    get_cohort_retention,
    get_daily_active_users_series,
    get_retention_summary,
    router as retention_router,
)
from .schemas import (
    ActiveUsersSummary,
    CBTModuleUsage,
    CohortRetentionPoint,
    CohortRetentionSeries,
    DailyActiveUsersPoint,
    DailyActiveUsersSeries,
    RetentionSummary,
    RetentionSummaryPoint,
    SCAAnalytics,
    UserProgress,
)

router = APIRouter(prefix="/api/v1/admin/analytics", tags=["admin-analytics"])
router.include_router(interventions_router)
router.include_router(retention_router)

__all__ = [
    "router",
    "SCAAnalytics",
    "CBTModuleUsage",
    "UserProgress",
    "ActiveUsersSummary",
    "DailyActiveUsersPoint",
    "DailyActiveUsersSeries",
    "CohortRetentionPoint",
    "CohortRetentionSeries",
    "RetentionSummaryPoint",
    "RetentionSummary",
    "anonymize_user_id",
    "calculate_engagement_score",
    "get_intervention_analytics",
    "get_cbt_module_usage",
    "get_user_progress_summary",
    "get_active_users_summary",
    "get_daily_active_users_series",
    "get_cohort_retention",
    "get_retention_summary",
]
