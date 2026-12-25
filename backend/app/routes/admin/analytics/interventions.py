"""Intervention plans, CBT module usage, and user progress analytics endpoints."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import List

from fastapi import APIRouter, Depends, Query
from sqlalchemy import and_, case, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import require_role
from app.database import get_async_db
from app.domains.mental_health.models.interventions import InterventionPlanRecord
from app.models.user import User

from .helpers import anonymize_user_id, calculate_engagement_score
from .schemas import CBTModuleUsage, SCAAnalytics, UserProgress

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/interventions", response_model=SCAAnalytics)
async def get_intervention_analytics(
    days: int = Query(30, ge=1, le=365, description="Timeframe in days"),
    current_user: User = Depends(require_role(["admin"])),
    db: AsyncSession = Depends(get_async_db),
):
    """Get analytics on intervention plan effectiveness (admin only)."""
    cutoff_date = datetime.now() - timedelta(days=days)

    total_plans = (
        await db.execute(
            select(func.count())
            .select_from(InterventionPlanRecord)
            .where(InterventionPlanRecord.created_at >= cutoff_date)
        )
    ).scalar() or 0

    active_plans = (
        await db.execute(
            select(func.count())
            .select_from(InterventionPlanRecord)
            .where(
                and_(
                    InterventionPlanRecord.created_at >= cutoff_date,
                    InterventionPlanRecord.status == "active",
                    InterventionPlanRecord.is_active == True,  # noqa: E712
                )
            )
        )
    ).scalar() or 0

    completed_plans = (
        await db.execute(
            select(func.count())
            .select_from(InterventionPlanRecord)
            .where(
                and_(
                    InterventionPlanRecord.created_at >= cutoff_date,
                    InterventionPlanRecord.status == "completed",
                )
            )
        )
    ).scalar() or 0

    archived_plans = (
        await db.execute(
            select(func.count())
            .select_from(InterventionPlanRecord)
            .where(
                and_(
                    InterventionPlanRecord.created_at >= cutoff_date,
                    InterventionPlanRecord.status == "archived",
                )
            )
        )
    ).scalar() or 0

    avg_completion_pct = (
        await db.execute(
            select(
                func.avg(
                    case(
                        (
                            InterventionPlanRecord.total_steps > 0,
                            InterventionPlanRecord.completed_steps
                            * 100.0
                            / InterventionPlanRecord.total_steps,
                        ),
                        else_=0,
                    )
                )
            ).where(InterventionPlanRecord.created_at >= cutoff_date)
        )
    ).scalar() or 0.0

    plans_viewed_24h = (
        await db.execute(
            select(func.count())
            .select_from(InterventionPlanRecord)
            .where(
                and_(
                    InterventionPlanRecord.created_at >= cutoff_date,
                    InterventionPlanRecord.last_viewed_at >= datetime.now() - timedelta(hours=24),
                )
            )
        )
    ).scalar() or 0

    plans_not_viewed_7d = (
        await db.execute(
            select(func.count())
            .select_from(InterventionPlanRecord)
            .where(
                and_(
                    InterventionPlanRecord.created_at >= cutoff_date,
                    InterventionPlanRecord.is_active == True,  # noqa: E712
                    func.coalesce(
                        InterventionPlanRecord.last_viewed_at,
                        InterventionPlanRecord.created_at,
                    )
                    < datetime.now() - timedelta(days=7),
                )
            )
        )
    ).scalar() or 0

    risk_distribution_result = await db.execute(
        select(InterventionPlanRecord.risk_level, func.count())
        .where(InterventionPlanRecord.created_at >= cutoff_date)
        .group_by(InterventionPlanRecord.risk_level)
    )
    risk_distribution = {}
    risk_labels = {0: "low", 1: "medium", 2: "high", 3: "critical", None: "unknown"}
    for risk_level, count in risk_distribution_result:
        risk_distribution[risk_labels.get(risk_level, "unknown")] = count

    completion_rate = (completed_plans / total_plans * 100) if total_plans > 0 else 0.0
    abandonment_rate = (archived_plans / total_plans * 100) if total_plans > 0 else 0.0

    avg_days_to_completion = (
        await db.execute(
            select(
                func.avg(
                    func.extract(
                        "epoch",
                        InterventionPlanRecord.updated_at - InterventionPlanRecord.created_at,
                    )
                    / 86400
                )
            ).where(
                and_(
                    InterventionPlanRecord.created_at >= cutoff_date,
                    InterventionPlanRecord.status == "completed",
                )
            )
        )
    ).scalar()

    outcomes = None
    try:
        from app.services.intervention_effectiveness_service import (
            compute_intervention_effectiveness,
        )

        eff = await compute_intervention_effectiveness(
            db, days=days, requested_by=f"admin:{current_user.id}"
        )
        outcomes = {
            "k_anonymity": eff["k_anonymity"],
            "dp_applied": eff["dp_applied"],
            "total_assignments": eff["total_assignments"],
            "suppressed_groups": eff["suppressed"],
            "interventions": eff["interventions"],
        }
    except Exception as exc:
        logger.warning("Outcome analytics unavailable: %s", exc)

    return SCAAnalytics(
        total_plans=total_plans,
        active_plans=active_plans,
        completed_plans=completed_plans,
        archived_plans=archived_plans,
        avg_completion_percentage=round(avg_completion_pct, 2),
        avg_days_to_completion=round(avg_days_to_completion, 2) if avg_days_to_completion else None,
        plans_viewed_in_24h=plans_viewed_24h,
        plans_not_viewed_in_7d=plans_not_viewed_7d,
        risk_level_distribution=risk_distribution,
        completion_rate=round(completion_rate, 2),
        abandonment_rate=round(abandonment_rate, 2),
        timeframe_days=days,
        generated_at=datetime.now(),
        outcomes=outcomes,
    )


@router.get("/cbt-modules/usage", response_model=List[CBTModuleUsage])
async def get_cbt_module_usage(
    days: int = Query(30, ge=1, le=365),
    current_user: User = Depends(require_role(["admin"])),
    db: AsyncSession = Depends(get_async_db),
):
    """Get CBT module usage statistics from intervention plans (admin only)."""
    del current_user
    cutoff_date = datetime.now() - timedelta(days=days)

    query = select(InterventionPlanRecord).where(InterventionPlanRecord.created_at >= cutoff_date)
    result = await db.execute(query)
    plans = result.scalars().all()

    module_stats: dict[str, dict] = {}
    for plan in plans:
        plan_data = plan.plan_data or {}
        plan_steps = plan_data.get("plan_steps", [])

        for step in plan_steps:
            step_title = step.get("title", "")
            if "CBT" in step_title or "Cognitive" in step_title or "Behavioral" in step_title:
                module_name = step_title
                if module_name not in module_stats:
                    module_stats[module_name] = {"count": 0, "total_steps": 0, "completed": 0}
                module_stats[module_name]["count"] += 1
                module_stats[module_name]["total_steps"] += 1
                if step.get("completed", False):
                    module_stats[module_name]["completed"] += 1

    usage_list = []
    for module_name, stats in module_stats.items():
        avg_completion = (
            (stats["completed"] / stats["total_steps"] * 100) if stats["total_steps"] > 0 else 0.0
        )
        usage_list.append(
            CBTModuleUsage(
                module_name=module_name,
                usage_count=stats["count"],
                avg_completion_rate=round(avg_completion, 2),
                total_steps=stats["total_steps"],
            )
        )

    usage_list.sort(key=lambda x: x.usage_count, reverse=True)
    return usage_list


@router.get("/users/progress", response_model=List[UserProgress])
async def get_user_progress_summary(
    limit: int = Query(50, ge=1, le=200),
    min_plans: int = Query(1, ge=1, description="Minimum number of plans to include user"),
    current_user: User = Depends(require_role(["admin"])),
    db: AsyncSession = Depends(get_async_db),
):
    """Get aggregated user progress across intervention plans (admin only)."""
    del current_user
    query = (
        select(
            InterventionPlanRecord.user_id,
            func.count(InterventionPlanRecord.id).label("total_plans"),
            func.sum(case((InterventionPlanRecord.status == "active", 1), else_=0)).label(
                "active_plans"
            ),
            func.sum(case((InterventionPlanRecord.status == "completed", 1), else_=0)).label(
                "completed_plans"
            ),
            func.avg(
                case(
                    (
                        InterventionPlanRecord.total_steps > 0,
                        InterventionPlanRecord.completed_steps
                        * 100.0
                        / InterventionPlanRecord.total_steps,
                    ),
                    else_=0,
                )
            ).label("avg_completion"),
            func.max(InterventionPlanRecord.created_at).label("last_plan_created"),
            func.max(InterventionPlanRecord.last_viewed_at).label("last_viewed"),
        )
        .group_by(InterventionPlanRecord.user_id)
        .having(func.count(InterventionPlanRecord.id) >= min_plans)
        .order_by(desc("total_plans"))
        .limit(limit)
    )

    result = await db.execute(query)
    user_stats = result.all()

    now = datetime.now()
    progress_list = []
    for stat in user_stats:
        days_since_last_viewed = None
        if stat.last_viewed:
            days_since_last_viewed = (now - stat.last_viewed).days

        engagement_score = calculate_engagement_score(
            total_plans=stat.total_plans,
            completed_plans=stat.completed_plans or 0,
            avg_completion=stat.avg_completion or 0.0,
            days_since_last=days_since_last_viewed,
        )

        progress_list.append(
            UserProgress(
                user_hash=anonymize_user_id(stat.user_id),
                total_plans=stat.total_plans,
                active_plans=stat.active_plans or 0,
                completed_plans=stat.completed_plans or 0,
                avg_completion_percentage=round(stat.avg_completion or 0.0, 2),
                last_plan_created=stat.last_plan_created,
                engagement_score=round(engagement_score, 2),
            )
        )

    return progress_list
