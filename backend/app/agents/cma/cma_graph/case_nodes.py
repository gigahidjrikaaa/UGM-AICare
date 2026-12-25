"""CMA graph nodes for ingestion, case creation, SLA calculation, and notification."""
from __future__ import annotations

import logging
import sys
from datetime import datetime, timedelta
from types import ModuleType

from langchain_core.runnables import RunnableConfig
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graph_state import CMAState
from app.core.langfuse_config import trace_agent
from app.services.event_bus import EventType

logger = logging.getLogger(__name__)


def _pkg() -> ModuleType:
    """Resolve the ``cma_graph`` package dynamically for test monkeypatching."""
    return sys.modules[__package__]


@trace_agent("CMA_Ingest")
async def ingest_escalation_node(state: CMAState) -> CMAState:
    """Node: Ingest escalation signal from STA.

    Validates that this is a high/critical severity case requiring
    CMA intervention.
    """
    pkg = _pkg()
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "cma::ingest_escalation", "cma")

    severity = state.get("sta_context", {}).get("severity", "low")
    if severity not in ("high", "critical"):
        errors = state.get("errors", [])
        errors.append(
            f"CMA should only handle high/critical cases, got severity={severity}"
        )
        state["errors"] = errors
        if execution_id:
            pkg.execution_tracker.fail_node(
                execution_id,
                "cma::ingest_escalation",
                f"Invalid severity: {severity}",
            )
        return state

    execution_path = state.get("execution_path", [])
    execution_path.append("ingest_escalation")
    state["execution_path"] = execution_path

    if execution_id:
        pkg.execution_tracker.complete_node(execution_id, "cma::ingest_escalation")

    logger.info(
        f"CMA ingested escalation: severity={severity}, "
        f"user_hash={state.get('user_hash')}"
    )
    return state


@trace_agent("CMA_CreateCase")
async def create_case_node(state: CMAState, config: RunnableConfig) -> CMAState:
    """Node: Create case record for manual intervention."""
    pkg = _pkg()
    db: AsyncSession = config["configurable"]["db"]
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "cma::create_case", "cma")

    try:
        severity_enum = pkg.CaseSeverityEnum
        status_enum = pkg.CaseStatusEnum
        severity_map = {
            "low": severity_enum.low,
            "moderate": severity_enum.med,
            "high": severity_enum.high,
            "critical": severity_enum.critical,
        }
        case_severity = severity_map.get(
            state.get("sta_context", {}).get("severity", "high").lower(),
            severity_enum.high,
        )

        risk_score = state.get("sta_context", {}).get("risk_score", 0.0)
        intent = state.get("sta_context", {}).get("intent", "unknown")
        severity = state.get("sta_context", {}).get("severity", "unknown")
        summary_redacted = (
            f"Risk score: {risk_score:.2f}, Intent: {intent}, "
            f"Severity: {severity}"
        )

        case = pkg.Case(
            status=status_enum.new,
            severity=case_severity,
            routed_pool="counselor",
            user_hash=state.get("user_hash", ""),
            session_id=state.get("session_id", ""),
            conversation_id=state.get("conversation_id"),
            summary_redacted=summary_redacted,
            created_at=datetime.now(),
            updated_at=datetime.now(),
        )

        db.add(case)
        await db.flush()
        await db.refresh(case)

        state.setdefault("cma_context", {})["case_id"] = str(case.id)
        state.setdefault("cma_context", {})["case_severity"] = case_severity.value
        state.setdefault("cma_context", {})["case_created"] = True
        execution_path = state.get("execution_path", [])
        execution_path.append("create_case")
        state["execution_path"] = execution_path

        if execution_id:
            pkg.execution_tracker.complete_node(
                execution_id,
                "cma::create_case",
                metrics={
                    "case_id": str(case.id),
                    "severity": case_severity.value,
                },
            )

        logger.info(f"CMA created case: ID={case.id}, severity={case_severity.value}")

    except Exception as e:
        error_msg = f"Case creation failed: {str(e)}"
        errors = state.get("errors", [])
        errors.append(error_msg)
        state["errors"] = errors
        logger.error(error_msg, exc_info=True)

        if execution_id:
            pkg.execution_tracker.fail_node(execution_id, "cma::create_case", str(e))

    return state


@trace_agent("CMA_CalculateSLA")
async def calculate_sla_node(state: CMAState, config: RunnableConfig) -> CMAState:
    """Node: Calculate SLA breach time based on severity."""
    pkg = _pkg()
    db: AsyncSession = config["configurable"]["db"]
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "cma::calculate_sla", "cma")

    try:
        if not state.get("cma_context", {}).get("case_id"):
            raise ValueError("No case_id found")

        severity = state.get("cma_context", {}).get("case_severity", "high")

        if severity == "critical":
            sla_minutes = pkg.settings.sda_sla_minutes
        else:
            sla_minutes = 60

        sla_breach_at = datetime.now() + timedelta(minutes=sla_minutes)

        case_id = state.get("cma_context", {}).get("case_id")
        if case_id:
            case = await db.get(pkg.Case, case_id)
            if case:
                case.sla_breach_at = sla_breach_at  # type: ignore[assignment]
                case.updated_at = datetime.now()  # type: ignore[assignment]
                db.add(case)
                await db.flush()

        state.setdefault("cma_context", {})["sla_breach_at"] = sla_breach_at.isoformat()
        execution_path = state.get("execution_path", [])
        execution_path.append("calculate_sla")
        state["execution_path"] = execution_path

        if execution_id:
            pkg.execution_tracker.complete_node(
                execution_id,
                "cma::calculate_sla",
                metrics={"sla_minutes": sla_minutes},
            )

        logger.info(f"CMA calculated SLA: breach at {sla_breach_at} ({sla_minutes} min)")

    except Exception as e:
        error_msg = f"SLA calculation failed: {str(e)}"
        errors = state.get("errors", [])
        errors.append(error_msg)
        state["errors"] = errors
        logger.error(error_msg, exc_info=True)

        if execution_id:
            pkg.execution_tracker.fail_node(execution_id, "cma::calculate_sla", str(e))

    return state


@trace_agent("CMA_NotifyCounsellor")
async def notify_counsellor_node(state: CMAState) -> CMAState:
    """Node: Emit event to notify counsellors of new case."""
    pkg = _pkg()
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "cma::notify_counsellor", "cma")

    try:
        if not state.get("cma_context", {}).get("case_id"):
            raise ValueError("No case_id found")

        severity = state.get("cma_context", {}).get("case_severity", "high")
        event_type = (
            EventType.CRITICAL_RISK_DETECTED
            if severity == "critical"
            else EventType.HIGH_RISK_DETECTED
        )

        await pkg.publish_event(
            event_type=event_type,
            source_agent="cma",
            data={
                "case_id": str(state.get("cma_context", {}).get("case_id")),
                "assigned_to": state.get("cma_context", {}).get("assigned_to"),
                "severity": severity,
                "user_hash": state.get("user_hash"),
                "session_id": state.get("session_id"),
                "sla_breach_at": state.get("cma_context", {}).get("sla_breach_at"),
                "triage_assessment_id": state.get("sta_context", {}).get("triage_assessment_id"),
            },
        )

        execution_path = state.get("execution_path", [])
        execution_path.append("notify_counsellor")
        state["execution_path"] = execution_path

        if execution_id:
            pkg.execution_tracker.complete_node(execution_id, "cma::notify_counsellor")

        logger.info(
            "CMA notified counsellors of case %s",
            (state.get("cma_context") or {}).get("case_id"),
        )

    except Exception as e:
        error_msg = f"Counsellor notification failed: {str(e)}"
        errors = state.get("errors", [])
        errors.append(error_msg)
        state["errors"] = errors
        logger.error(error_msg, exc_info=True)

        if execution_id:
            pkg.execution_tracker.fail_node(execution_id, "cma::notify_counsellor", str(e))

    return state
