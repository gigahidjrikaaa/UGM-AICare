"""Pydantic response schemas for admin analytics endpoints."""
from __future__ import annotations

from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class SCAAnalytics(BaseModel):
    """Analytics for TCA/TCA effectiveness."""

    total_plans: int
    active_plans: int
    completed_plans: int
    archived_plans: int

    avg_completion_percentage: float
    avg_days_to_completion: Optional[float]
    plans_viewed_in_24h: int
    plans_not_viewed_in_7d: int

    risk_level_distribution: dict[str, int]

    completion_rate: float
    abandonment_rate: float

    timeframe_days: int
    generated_at: datetime

    outcomes: Optional[dict] = None


class CBTModuleUsage(BaseModel):
    """CBT module usage statistics."""

    module_name: str
    usage_count: int
    avg_completion_rate: float
    total_steps: int


class UserProgress(BaseModel):
    """Individual user progress summary."""

    user_hash: str
    total_plans: int
    active_plans: int
    completed_plans: int
    avg_completion_percentage: float
    last_plan_created: datetime
    engagement_score: float = Field(description="0-100 score based on activity")


class ActiveUsersSummary(BaseModel):
    """Top-level active user counters."""

    dau: int = Field(description="Daily active users (unique users today)")
    wau: int = Field(description="Weekly active users (unique users last 7 days, inclusive)")
    mau: int = Field(description="Monthly active users (unique users last 30 days, inclusive)")
    as_of: date


class DailyActiveUsersPoint(BaseModel):
    activity_date: date
    active_users: int
    total_requests: int


class DailyActiveUsersSeries(BaseModel):
    days: int
    generated_at: datetime
    points: List[DailyActiveUsersPoint]


class CohortRetentionPoint(BaseModel):
    cohort_date: date
    day_n: int
    cohort_size: int
    retained_users: int
    retention_rate: float


class CohortRetentionSeries(BaseModel):
    cohort_days: int
    day_n_values: List[int]
    generated_at: datetime
    points: List[CohortRetentionPoint]


class RetentionSummaryPoint(BaseModel):
    day_n: int
    cohort_size: int
    retained_users: int
    retention_rate: float


class RetentionSummary(BaseModel):
    cohort_date: date | None
    day_n_values: List[int]
    generated_at: datetime
    points: List[RetentionSummaryPoint]
