"""Intervention plan progress tools."""
from __future__ import annotations

import logging
from typing import Any, Dict, Optional

from sqlalchemy import desc, func, select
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
                    InterventionPlanRecord.is_active == True,  # noqa: E712
                    InterventionPlanRecord.status != "completed",
                )
                .order_by(desc(InterventionPlanRecord.created_at))
            )
            plans = result.scalars().all()

        valid_plans = [plan for plan in plans if plan is not None]
        plan_ids = [plan.id for plan in valid_plans]
        completions_by_plan: dict[int, int] = {}
        if plan_ids:
            completions_rows = (
                await db.execute(
                    select(
                        InterventionPlanStepCompletion.plan_id,
                        func.count(InterventionPlanStepCompletion.id),
                    )
                    .where(
                        InterventionPlanStepCompletion.plan_id.in_(plan_ids),
                        InterventionPlanStepCompletion.completed == True,  # noqa: E712
                    )
                    .group_by(InterventionPlanStepCompletion.plan_id)
                )
            ).all()
            completions_by_plan = {
                int(plan_id_val): int(cnt or 0)
                for plan_id_val, cnt in completions_rows
            }

        plan_data = []
        for plan in valid_plans:
            plan_data_dict = plan.plan_data if isinstance(plan.plan_data, dict) else {}
            total_steps = int(plan.total_steps or len(plan_data_dict.get("plan_steps") or []))
            completed_steps = completions_by_plan.get(int(plan.id), 0)
            progress_pct = (completed_steps / total_steps * 100) if total_steps > 0 else 0
            is_complete = plan.status == "completed"
            plan_type = plan_data_dict.get("plan_type") or plan.plan_title

            created_at_str = plan.created_at.isoformat() if plan.created_at else None
            completed_at_str = (
                plan.updated_at.isoformat() if (is_complete and plan.updated_at) else None
            )

            plan_data.append({
                "plan_id": plan.id,
                "plan_type": plan_type,
                "total_steps": total_steps,
                "completed_steps": completed_steps,
                "progress_percentage": progress_pct,
                "is_complete": is_complete,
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
