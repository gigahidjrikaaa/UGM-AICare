"""TCA plan persistence node."""
from __future__ import annotations

import logging
import sys
from types import ModuleType

from langchain_core.runnables import RunnableConfig
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graph_state import TCAState
from app.core.langfuse_config import trace_agent

logger = logging.getLogger(__name__)


def _pkg() -> ModuleType:
    """Resolve the ``tca_graph`` package dynamically for test monkeypatching."""
    return sys.modules[__package__]


@trace_agent("TCA_PersistPlan")
async def persist_plan_node(state: TCAState, config: RunnableConfig) -> TCAState:
    """Node: Persist intervention plan to database and schedule follow-up."""
    pkg = _pkg()
    db: AsyncSession = config["configurable"]["db"]
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "tca::persist_plan", "tca")

    try:
        if not state.get("tca_context", {}).get("should_intervene"):
            logger.info("TCA skipping plan persistence (should_intervene=False)")
            state["execution_path"].append("persist_plan")
            if execution_id:
                pkg.execution_tracker.complete_node(execution_id, "tca::persist_plan")
            return state

        intervention_type = state.get("tca_context", {}).get("intervention_type", "general_coping")
        raw_plan_data = state.get("tca_context", {}).get("intervention_plan", {})

        plan_steps_raw = raw_plan_data.get("plan_steps", []) if raw_plan_data else []
        resources_raw = raw_plan_data.get("resource_cards", []) if raw_plan_data else []
        next_check_in_raw = raw_plan_data.get("next_check_in") if raw_plan_data else None

        plan_steps = [
            pkg.PlanStep(
                title=step.get("title", step.get("label", "Step")),
                description=step.get("description", ""),
                completed=step.get("completed", False),
            )
            for step in plan_steps_raw
        ]

        resource_cards = [
            pkg.ResourceCard(
                title=card.get("title", "Resource"),
                url=card.get("url", "#"),
                description=card.get("description", card.get("summary", "")),
                resource_type=card.get("resource_type", "link"),
                activity_id=card.get("activity_id"),
            )
            for card in resources_raw
        ]

        next_check_in = None
        if next_check_in_raw:
            next_check_in = pkg.NextCheckIn(
                timeframe=next_check_in_raw.get("timeframe", "24 hours"),
                method=next_check_in_raw.get("method", "chat"),
            )

        validated_plan_data = pkg.InterventionPlanData(
            plan_steps=plan_steps,
            resource_cards=resource_cards,
            next_check_in=next_check_in,
        )

        plan_data_dict = validated_plan_data.model_dump(mode="json")
        plan_data_dict["intervention_type"] = intervention_type

        jitai_selection = state.get("tca_context", {}).get("jitai_selection")
        if jitai_selection:
            plan_data_dict["jitai"] = jitai_selection

        total_steps = len(plan_steps)

        conv_id = state.get("conversation_id")
        if isinstance(conv_id, str) or conv_id == 0 or not conv_id:
            conv_id = None

        plan = pkg.InterventionPlanRecord(
            user_id=state.get("user_id"),
            session_id=state.get("session_id"),
            conversation_id=conv_id,
            plan_title=f"{intervention_type.replace('_', ' ').title() if intervention_type else 'General'} Intervention Plan",
            risk_level=state.get("sta_context", {}).get("risk_level", 0),
            plan_data=plan_data_dict,
            total_steps=total_steps,
            completed_steps=0,
            completion_tracking={},
            status="active",
        )

        db.add(plan)
        await db.flush()

        try:
            from app.services.plan_followup_service import schedule_plan_followup

            await schedule_plan_followup(db, plan, commit=False)
        except Exception as followup_exc:
            logger.warning("Plan follow-up scheduling skipped: %s", followup_exc)

        try:
            from app.services.intervention_outcome_service import ensure_assignment_for_plan

            await ensure_assignment_for_plan(db, plan, commit=False)
        except Exception as assignment_exc:
            logger.warning("Intervention assignment skipped: %s", assignment_exc)

        logger.info(
            f"TCA persisted intervention plan: ID={plan.id}, user_id={plan.user_id}, "
            f"is_active={plan.is_active}, status={plan.status}"
        )

        state.setdefault("tca_context", {})["intervention_plan_id"] = plan.id
        state["execution_path"].append("persist_plan")

        if execution_id:
            pkg.execution_tracker.complete_node(
                execution_id,
                "tca::persist_plan",
                metrics={"plan_id": plan.id},
            )

        logger.info(f"TCA persisted intervention plan: ID={plan.id}")

    except Exception as e:
        error_msg = f"Plan persistence failed: {str(e)}"
        state["errors"].append(error_msg)
        logger.error(error_msg, exc_info=True)

        if execution_id:
            pkg.execution_tracker.fail_node(execution_id, "tca::persist_plan", str(e))

    return state
