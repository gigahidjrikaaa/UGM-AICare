"""Intervention plan progress tools."""
from __future__ import annotations

import logging
from typing import Any, Dict, Optional

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.shared.tools.registry import register_tool
from app.domains.mental_health.models import (
    InterventionPlanRecord,
    InterventionPlanStepCompletion,
)

logger = logging.getLogger(__name__)


@register_tool(
    name="get_intervention_plan_progress",
    description="Get progress on intervention plans (CBT modules, coping strategies). Shows step completion status and overall progress percentage.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "integer",
                "description": "The user's ID",
            },
            "plan_id": {
                "type": "integer",
                "description": "Optional specific plan ID (if omitted, returns all active plans)",
            },
        },
        "required": ["user_id"],
    },
    category="progress_tracking",
    requires_db=True,
    requires_user_id=False,
)
async def get_intervention_plan_progress(
    db: AsyncSession,
    user_id: int,
    plan_id: Optional[int] = None,
    **kwargs,
) -> Dict[str, Any]:
    """Get intervention plan completion progress."""
    try:
        if plan_id:
            result = await db.execute(
                select(InterventionPlanRecord).where(
                    InterventionPlanRecord.id == plan_id,
                    InterventionPlanRecord.user_id == user_id,
                )
            )
            plans = [result.scalar_one_or_none()]
            if plans[0] is None:
                return {
                    "error": "Plan not found",
                    "user_id": user_id,
                    "plan_id": plan_id,
                }
        else:
            result = await db.execute(
                select(InterventionPlanRecord)
                .where(
                    InterventionPlanRecord.user_id == user_id,
                    InterventionPlanRecord.completed_at.is_(None),
                )
                .order_by(desc(InterventionPlanRecord.created_at))
            )
            plans = result.scalars().all()

        plan_data = []
        for plan in plans:
            if plan is None:
                continue

            completions_result = await db.execute(
                select(InterventionPlanStepCompletion)
                .where(InterventionPlanStepCompletion.plan_record_id == plan.id)
            )
            completions = completions_result.scalars().all()

            total_steps = len(plan.plan_steps) if plan.plan_steps else 0
            completed_steps = len(completions)
            progress_pct = (completed_steps / total_steps * 100) if total_steps > 0 else 0

            created_at_str = plan.created_at.isoformat() if plan.created_at else None
            completed_at_str = plan.completed_at.isoformat() if plan.completed_at else None

            plan_data.append({
                "plan_id": plan.id,
                "plan_type": plan.plan_type,
                "total_steps": total_steps,
                "completed_steps": completed_steps,
                "progress_percentage": progress_pct,
                "is_complete": plan.completed_at is not None,
                "created_at": created_at_str,
                "completed_at": completed_at_str,
            })

        return {
            "user_id": user_id,
            "total_plans": len(plan_data),
            "plans": plan_data,
        }
    except Exception as e:
        logger.error(f"Error fetching intervention progress for user {user_id}: {e}")
        return {
            "error": str(e),
            "user_id": user_id,
        }


@register_tool(
    name="get_user_intervention_plan_progress",
    description="Compatibility alias for get_intervention_plan_progress. Returns progress on intervention plans for the current user.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "integer",
                "description": "The user's ID",
            },
            "plan_id": {
                "type": "integer",
                "description": "Optional specific plan ID (if omitted, returns all active plans)",
            },
        },
        "required": ["user_id"],
    },
    category="progress_tracking",
    requires_db=True,
    requires_user_id=False,
)
async def get_user_intervention_plan_progress(
    db: AsyncSession,
    user_id: int,
    plan_id: Optional[int] = None,
    **kwargs,
) -> Dict[str, Any]:
    """Backward-compatible alias for intervention progress lookup."""
    return await get_intervention_plan_progress(
        db=db,
        user_id=user_id,
        plan_id=plan_id,
        **kwargs,
    )
