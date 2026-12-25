"""TCA plan generation node and JITAI adaptive activity selection helpers."""
from __future__ import annotations

import logging
import sys
from types import ModuleType
from typing import Any

from langchain_core.runnables import RunnableConfig
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graph_state import TCAState
from app.core.langfuse_config import trace_agent

logger = logging.getLogger(__name__)


def _pkg() -> ModuleType:
    """Resolve the ``tca_graph`` package dynamically for test monkeypatching."""
    return sys.modules[__package__]


async def _select_jitai_activity(state: TCAState, config: RunnableConfig):
    """Return the JITAI Phase 4 adaptive selection, or None when disabled."""
    from app.core.settings import settings

    if not (settings.jitai_enabled and settings.jitai_experiment_enabled):
        return None
    db = (config.get("configurable") or {}).get("db")
    user_id = state.get("user_id")
    if db is None or user_id is None:
        return None
    from app.services.adaptive_selection_service import recommend_activity

    return await recommend_activity(db, user_id=user_id)


def _apply_selected_activity(state: TCAState, activity_id: Any) -> None:
    """Ensure the adaptively selected activity is the plan's primary card."""
    if not activity_id:
        return
    from app.agents.tca.activities_catalog import get_activity_by_id

    activity = get_activity_by_id(str(activity_id))
    if activity is None:
        return

    plan = state.setdefault("tca_context", {}).setdefault("intervention_plan", {})
    cards = plan.setdefault("resource_cards", [])
    if any(isinstance(c, dict) and c.get("activity_id") == activity_id for c in cards):
        return

    card = activity.to_resource_card()
    card.setdefault("resource_type", "activity")
    cards.insert(0, card)


@trace_agent("TCA_GeneratePlan")
async def generate_plan_node(state: TCAState, config: RunnableConfig) -> TCAState:
    """Node: Generate personalized intervention plan using Gemini AI."""
    pkg = _pkg()
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "tca::generate_plan", "tca")

    try:
        if not state.get("tca_context", {}).get("should_intervene", True):
            logger.info("TCA skipping plan generation (should_intervene=False)")
            state["execution_path"].append("generate_plan")
            if execution_id:
                pkg.execution_tracker.complete_node(execution_id, "tca::generate_plan")
            return state

        sca_service = pkg.TherapeuticCoachService()

        guidance_block = ""
        try:
            from app.services.knowledge_retrieval_service import (
                render_guidance_block,
                retrieve,
            )

            db: AsyncSession = config["configurable"]["db"]
            retrieved = await retrieve(db, state.get("message", "") or "")
            guidance_block = render_guidance_block(retrieved)
            if guidance_block:
                logger.info("TCA RAG grounding: %d chunk(s) retrieved", len(retrieved))
        except Exception as rag_exc:
            logger.warning("TCA RAG retrieval skipped: %s", rag_exc)

        request = pkg.TCAInterveneRequest(
            intent=state.get("sta_context", {}).get("intent", "general_support"),
            user_hash=state["user_hash"],
            session_id=state["session_id"],
            options={
                "risk_level": state.get("sta_context", {}).get("severity", "moderate"),
                "severity": state.get("sta_context", {}).get("severity", "moderate"),
                "guidance_block": guidance_block,
            },
        )

        response = await sca_service.intervene(
            payload=request,
            use_gemini_plan=True,
            plan_type=state.get("tca_context", {}).get("intervention_type", "general_coping"),
            user_message=state.get("message", ""),
            sta_context={
                "risk_level": state.get("sta_context", {}).get("risk_level"),
                "severity": state.get("sta_context", {}).get("severity"),
                "risk_score": state.get("sta_context", {}).get("risk_score"),
            },
        )

        state.setdefault("tca_context", {})["intervention_plan"] = {
            "plan_steps": [
                {
                    "id": getattr(step, "id", None),
                    "title": getattr(step, "title", getattr(step, "label", "Step")),
                    "description": getattr(step, "description", getattr(step, "summary", "")),
                    "duration_min": getattr(step, "duration_min", 5),
                }
                for step in response.plan_steps
            ],
            "resource_cards": [
                {
                    "resource_id": card.resource_id,
                    "title": card.title,
                    "description": card.description,
                    "url": card.url,
                    "resource_type": getattr(card, "resource_type", "link"),
                    "activity_id": getattr(card, "activity_id", None),
                }
                for card in response.resource_cards
            ],
        }

        try:
            selection = await _select_jitai_activity(state, config)
            if selection is not None:
                state.setdefault("tca_context", {})["jitai_selection"] = {
                    "activity_id": selection.activity_id,
                    "method": selection.method,
                    "arm": selection.arm,
                    "experiment_key": selection.experiment_key,
                }
                _apply_selected_activity(state, selection.activity_id)
        except Exception as jitai_exc:
            logger.warning("Adaptive selection skipped: %s", jitai_exc)

        state["execution_path"].append("generate_plan")

        if execution_id:
            pkg.execution_tracker.complete_node(
                execution_id,
                "tca::generate_plan",
                metrics={
                    "num_steps": len(response.plan_steps),
                    "num_resources": len(response.resource_cards),
                },
            )

        logger.info(
            f"TCA generated plan: {len(response.plan_steps)} steps, "
            f"{len(response.resource_cards)} resources"
        )

    except Exception as e:
        error_msg = f"Plan generation failed: {str(e)}"
        state["errors"].append(error_msg)
        logger.error(error_msg, exc_info=True)

        if execution_id:
            pkg.execution_tracker.fail_node(execution_id, "tca::generate_plan", str(e))

    return state
