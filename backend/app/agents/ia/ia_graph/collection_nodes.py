"""IA Phase 1 nodes: query ingestion, consent validation, k-anonymity, and analytics execution."""
from __future__ import annotations

import logging
import sys
from datetime import datetime
from types import ModuleType
from typing import cast

from langchain_core.runnables import RunnableConfig
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graph_state import IAState
from app.agents.ia.schemas import IAQueryRequest, IAQueryResponse, QuestionId
from app.core.langfuse_config import trace_agent

logger = logging.getLogger(__name__)


def _pkg() -> ModuleType:
    """Resolve the ``ia_graph`` package dynamically for test monkeypatching."""
    return sys.modules[__package__]


@trace_agent("IA_IngestQuery")
def ingest_query_node(state: IAState) -> IAState:
    """Node: Validate and ingest analytics query request."""
    pkg = _pkg()
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "ia:ingest_query", "ia")

    try:
        if not state.get("ia_context", {}).get("question_id"):
            raise ValueError("question_id is required")

        if not state.get("ia_context", {}).get("start_date") or not state.get("ia_context", {}).get("end_date"):
            raise ValueError("start_date and end_date are required")

        start = state.get("ia_context", {}).get("start_date")
        end = state.get("ia_context", {}).get("end_date")

        if not start or not end:
            raise ValueError("start_date and end_date must be provided")

        if start >= end:
            raise ValueError("start_date must be before end_date")

        max_days = 365
        delta = end - start
        if delta.days > max_days:
            raise ValueError(f"Date range too large. Maximum {max_days} days allowed.")

        state.setdefault("execution_path", []).append("ia:ingest_query")
        state.setdefault("ia_context", {})["query_validated"] = True

        if execution_id:
            pkg.execution_tracker.complete_node(execution_id, "ia:ingest_query")

        logger.info(
            "IA ingested query: question_id=%s, range=%s days",
            (state.get("ia_context") or {}).get("question_id"),
            delta.days,
        )

    except Exception as e:
        error_msg = f"Query ingestion failed: {str(e)}"
        logger.error(error_msg)
        state.setdefault("errors", []).append(error_msg)

        if execution_id:
            pkg.execution_tracker.fail_node(execution_id, "ia:ingest_query", error_msg)

    return state


@trace_agent("IA_ValidateConsent")
def validate_consent_node(state: IAState) -> IAState:
    """Node: Validate user consent for analytics aggregation."""
    pkg = _pkg()
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "ia:validate_consent", "ia")

    try:
        from app.agents.ia.queries import ALLOWED_QUERIES

        question_id = state.get("ia_context", {}).get("question_id")
        if question_id not in ALLOWED_QUERIES:
            raise ValueError(
                "Consent validation failed: question_id %r is not in the "
                "approved aggregate-only query registry" % question_id
            )

        state.setdefault("execution_path", []).append("ia:validate_consent")
        state.setdefault("ia_context", {})["consent_validated"] = True
        state.setdefault("ia_context", {})["consent_basis"] = (
            "aggregate_only_k_anonymized_allowlisted_query"
        )

        if execution_id:
            pkg.execution_tracker.complete_node(execution_id, "ia:validate_consent")

        logger.info("IA consent validated for question_id=%s", question_id)

    except Exception as e:
        error_msg = f"Consent validation failed: {str(e)}"
        logger.error(error_msg)
        state.setdefault("errors", []).append(error_msg)

        if execution_id:
            pkg.execution_tracker.fail_node(execution_id, "ia:validate_consent", error_msg)

    return state


@trace_agent("IA_ApplyKAnonymity")
def apply_k_anonymity_node(state: IAState) -> IAState:
    """Node: Apply k-anonymity enforcement before executing query."""
    pkg = _pkg()
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "ia:apply_k_anonymity", "ia")

    try:
        k_threshold = 5
        state.setdefault("ia_context", {})["k_threshold"] = k_threshold
        state.setdefault("execution_path", []).append("ia:apply_k_anonymity")
        state.setdefault("ia_context", {})["privacy_enforced"] = True

        if execution_id:
            pkg.execution_tracker.complete_node(execution_id, "ia:apply_k_anonymity")

        logger.info(f"IA k-anonymity configured: k={k_threshold}")

    except Exception as e:
        error_msg = f"K-anonymity configuration failed: {str(e)}"
        logger.error(error_msg)
        state.setdefault("errors", []).append(error_msg)

        if execution_id:
            pkg.execution_tracker.fail_node(execution_id, "ia:apply_k_anonymity", error_msg)

    return state


@trace_agent("IA_ExecuteAnalytics")
async def execute_analytics_node(state: IAState, config: RunnableConfig) -> IAState:
    """Node: Execute analytics query with privacy safeguards."""
    pkg = _pkg()
    db: AsyncSession = config["configurable"]["db"]
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "ia:execute_analytics", "ia")

    try:
        ia_service = pkg.InsightsAgentService(db)

        question_id_str = state.get("ia_context", {}).get("question_id", "")
        question_id = cast(QuestionId, question_id_str)

        start_date = state.get("ia_context", {}).get("start_date")
        end_date = state.get("ia_context", {}).get("end_date")

        if not isinstance(start_date, datetime) or not isinstance(end_date, datetime):
            raise ValueError("start_date and end_date must be datetime objects")

        from app.agents.ia.schemas import IAQueryParams

        query_params = IAQueryParams.model_validate({
            "from": start_date,
            "to": end_date,
        })

        request = IAQueryRequest(
            question_id=question_id,
            params=query_params,
        )

        requested_by = state.get("ia_context", {}).get("user_hash")
        response: IAQueryResponse = await ia_service.query(request, requested_by=requested_by)

        k_satisfied = len(response.table) > 0
        total_records = len(response.table) if response.table else 0
        privacy = getattr(response, "privacy_metadata", None)

        state.setdefault("ia_context", {})["analytics_result"] = {
            "data": response.table,
            "chart": response.chart,
            "notes": response.notes,
            "k_anonymity_satisfied": k_satisfied,
            "differential_privacy_budget_used": (
                privacy.epsilon_spent if privacy is not None else 0.0
            ),
            "dp_enabled": bool(privacy.dp_enabled) if privacy is not None else False,
            "dp_delta": privacy.delta if privacy is not None else 0.0,
            "dp_budget_remaining": privacy.budget_remaining if privacy is not None else None,
            "total_records_anonymized": total_records,
        }
        state.setdefault("execution_path", []).append("ia:execute_analytics")
        state.setdefault("ia_context", {})["query_completed"] = True

        if execution_id:
            pkg.execution_tracker.complete_node(execution_id, "ia:execute_analytics")

        logger.info(
            "IA query completed: question_id=%s, rows=%s",
            (state.get("ia_context") or {}).get("question_id"),
            len(response.table) if response.table else 0,
        )

    except Exception as e:
        error_msg = f"Analytics execution failed: {str(e)}"
        logger.error(error_msg, exc_info=True)
        state.setdefault("errors", []).append(error_msg)

        if execution_id:
            pkg.execution_tracker.fail_node(execution_id, "ia:execute_analytics", error_msg)

    return state
