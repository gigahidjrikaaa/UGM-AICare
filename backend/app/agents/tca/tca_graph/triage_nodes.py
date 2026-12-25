"""TCA triage ingestion, intervention type mapping, and safety review nodes."""
from __future__ import annotations

import logging
import sys
from types import ModuleType

from app.agents.graph_state import TCAState
from app.core.langfuse_config import trace_agent

logger = logging.getLogger(__name__)


def _pkg() -> ModuleType:
    """Resolve the ``tca_graph`` package dynamically for test monkeypatching."""
    return sys.modules[__package__]


@trace_agent("TCA_Ingest")
async def ingest_triage_signal_node(state: TCAState) -> TCAState:
    """Node: Ingest triage signal from STA and validate risk assessment fields."""
    pkg = _pkg()
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "tca::ingest_triage_signal", "tca")

    if not state.get("sta_context", {}).get("severity") or not state.get("sta_context", {}).get("intent"):
        state["errors"].append("Missing STA risk assessment data")
        if execution_id:
            pkg.execution_tracker.fail_node(
                execution_id,
                "tca::ingest_triage_signal",
                "Missing STA data",
            )
        return state

    state["execution_path"].append("ingest_triage_signal")

    if execution_id:
        pkg.execution_tracker.complete_node(execution_id, "tca::ingest_triage_signal")

    logger.info(
        "TCA ingested triage signal: severity=%s, intent=%s",
        (state.get("sta_context") or {}).get("severity"),
        (state.get("sta_context") or {}).get("intent"),
    )
    return state


@trace_agent("TCA_DetermineType")
async def determine_intervention_type_node(state: TCAState) -> TCAState:
    """Node: Map intent and severity to intervention plan type."""
    pkg = _pkg()
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "tca::determine_intervention_type", "tca")

    try:
        intent = state.get("sta_context", {}).get("intent", "").lower()
        _ = state.get("sta_context", {}).get("severity", "low").lower()

        if intent in ("crisis", "panic", "anxiety", "acute_stress"):
            intervention_type = "calm_down"
        elif intent in ("overwhelmed", "stuck", "confused", "academic_stress"):
            intervention_type = "break_down_problem"
        else:
            intervention_type = "general_coping"

        state.setdefault("tca_context", {})["intervention_type"] = intervention_type
        state.setdefault("tca_context", {})["should_intervene"] = True
        state["execution_path"].append("determine_intervention_type")

        if execution_id:
            pkg.execution_tracker.complete_node(
                execution_id,
                "tca::determine_intervention_type",
                metrics={"intervention_type": intervention_type},
            )

        logger.info(f"TCA determined intervention type: {intervention_type}")

    except Exception as e:
        error_msg = f"Failed to determine intervention type: {str(e)}"
        state["errors"].append(error_msg)
        logger.error(error_msg, exc_info=True)

        if execution_id:
            pkg.execution_tracker.fail_node(
                execution_id,
                "tca::determine_intervention_type",
                str(e),
            )

    return state


@trace_agent("TCA_SafetyReview")
async def safety_review_node(state: TCAState) -> TCAState:
    """Node: Apply safety checks BEFORE plan generation."""
    pkg = _pkg()
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "tca::safety_review", "tca")

    try:
        severity = state.get("sta_context", {}).get("severity", "low")

        if severity in ("high", "critical") and not state.get("parallel_crisis_mode"):
            state.setdefault("tca_context", {})["should_intervene"] = False
            state["errors"].append(
                "Safety review: High/critical severity should route to CMA, not TCA alone"
            )
            logger.warning(
                "TCA safety review blocked (solo mode): severity=%s", severity
            )

        state["execution_path"].append("safety_review")

        if execution_id:
            pkg.execution_tracker.complete_node(
                execution_id,
                "tca::safety_review",
                metrics={"should_intervene": state.get("tca_context", {}).get("should_intervene", False)},
            )

        logger.info(
            "TCA safety review passed: should_intervene=%s",
            (state.get("tca_context") or {}).get("should_intervene"),
        )

    except Exception as e:
        error_msg = f"Safety review failed: {str(e)}"
        state["errors"].append(error_msg)
        logger.error(error_msg, exc_info=True)

        if execution_id:
            pkg.execution_tracker.fail_node(execution_id, "tca::safety_review", str(e))

    return state
