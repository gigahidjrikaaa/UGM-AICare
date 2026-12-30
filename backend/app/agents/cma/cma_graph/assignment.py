"""CMA auto-assignment node and audit/attestation recording."""
from __future__ import annotations

import logging
import sys
from datetime import datetime
from types import ModuleType

from langchain_core.runnables import RunnableConfig
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graph_state import CMAState
from app.core.langfuse_config import trace_agent
from app.services.event_bus import EventType

logger = logging.getLogger(__name__)


def _pkg() -> ModuleType:
    """Resolve the ``cma_graph`` package dynamically for test monkeypatching."""
    return sys.modules[__package__]


async def _record_assignment_audit_and_attestation(
    db: AsyncSession,
    state: CMAState,
    *,
    case_id: str,
    assignment_id: str,
    assigned_counsellor_id_str: str,
    assigned_workload: int,
) -> None:
    """Record ComplianceAuditLog and queue AutopilotAction(publish_attestation).

    Attestation pipeline failure must never block the core assignment.
    """
    try:
        from app.services.compliance_service import record_audit_event
        from app.domains.mental_health.services.autopilot_action_service import (
            enqueue_action,
            hash_payload,
            build_idempotency_key,
        )
        from app.domains.mental_health.models.autopilot_actions import (
            AutopilotActionType,
        )

        severity_val = state.get("cma_context", {}).get("case_severity", "high")
        att_payload: dict = {
            "schema": "aicare.case.auto_assignment.v1",
            "attestation_type": "case_auto_assignment",
            "case_id": str(case_id),
            "assigned_to": assigned_counsellor_id_str,
            "assignment_id": str(assignment_id),
            "severity": severity_val,
            "user_hash": state.get("user_hash", ""),
            "session_id": state.get("session_id"),
            "assigned_at": datetime.now().isoformat(),
            "assignment_reason": "auto_assigned_lowest_workload",
            "workload_at_assignment": int(assigned_workload),
            "agent": "cma",
        }
        payload_hash = hash_payload(att_payload)

        att_action = await enqueue_action(
            db,
            action_type=AutopilotActionType.publish_attestation,
            risk_level=severity_val,
            idempotency_key=build_idempotency_key(
                f"cma-auto-assignment:{case_id}:{assignment_id}"
            ),
            payload_json={
                **att_payload,
                "payload_hash": f"0x{payload_hash}",
                "metadata_uri": "",
            },
            commit=False,
        )

        await record_audit_event(
            db,
            actor_id=None,
            actor_role="cma",
            action="cma.case_auto_assigned",
            entity_type="case",
            entity_id=str(case_id),
            extra_data={
                "assignment_id": str(assignment_id),
                "assigned_to": assigned_counsellor_id_str,
                "severity": severity_val,
                "autopilot_action_id": int(att_action.id),
                "payload_hash": payload_hash,
            },
        )

        state["assignment_attestation_action_id"] = int(att_action.id)
        logger.info(
            "CMA assignment audit + attestation action queued: action_id=%s, case=%s",
            att_action.id,
            case_id,
        )
    except Exception as att_err:
        logger.warning(
            "Failed to queue CMA assignment attestation for case %s: %s",
            case_id,
            att_err,
        )


@trace_agent("CMA_AutoAssign")
async def auto_assign_node(state: CMAState, config: RunnableConfig) -> CMAState:
    """Node: Auto-assign case to available counsellor with workload balancing."""
    pkg = _pkg()
    db: AsyncSession = config["configurable"]["db"]
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "cma::auto_assign", "cma")

    try:
        case_id = state.get("cma_context", {}).get("case_id")
        if not case_id:
            raise ValueError("No case_id found for assignment")

        counselor_cls = pkg.Counselor
        app_user_cls = pkg.AppUser
        case_cls = pkg.Case
        status_enum = pkg.CaseStatusEnum

        counsellors_stmt = (
            select(counselor_cls)
            .join(app_user_cls, app_user_cls.id == counselor_cls.user_id, isouter=True)
            .where(
                counselor_cls.is_available == True,  # noqa: E712
                or_(
                    counselor_cls.user_id.is_(None),
                    app_user_cls.role.in_(["counselor", "admin"]),
                ),
            )
        )
        counsellors_result = await db.execute(counsellors_stmt)
        counsellors = counsellors_result.scalars().all()

        if not counsellors:
            logger.warning("No counsellors available for auto-assignment")
            execution_path = state.get("execution_path", [])
            execution_path.append("auto_assign")
            state["execution_path"] = execution_path
            state.setdefault("cma_context", {})["assigned_to"] = None
            state.setdefault("cma_context", {})["assignment_reason"] = "no_counsellors_available"

            if execution_id:
                pkg.execution_tracker.complete_node(
                    execution_id,
                    "cma::auto_assign",
                    metrics={
                        "assigned": False,
                        "reason": "no_counsellors_available",
                    },
                )
            return state

        active_statuses = [
            status_enum.new,
            status_enum.in_progress,
            status_enum.waiting,
        ]

        counsellor_id_strs = [str(c.id) for c in counsellors]
        workload_stmt = (
            select(case_cls.assigned_to, func.count(case_cls.id))
            .where(
                case_cls.assigned_to.in_(counsellor_id_strs),
                case_cls.status.in_(active_statuses),
            )
            .group_by(case_cls.assigned_to)
        )
        workload_rows = (await db.execute(workload_stmt)).all()
        workload_by_id_str = {
            str(assigned_to): int(cnt or 0)
            for assigned_to, cnt in workload_rows
            if assigned_to is not None
        }
        counsellor_workload = {
            c.id: workload_by_id_str.get(str(c.id), 0) for c in counsellors
        }

        assigned_counsellor_id = min(
            counsellor_workload.keys(),
            key=lambda cid: counsellor_workload[cid],
        )
        assigned_workload = counsellor_workload[assigned_counsellor_id]
        assigned_counsellor_id_str = str(assigned_counsellor_id)

        async with db.begin_nested():
            from app.models.agent_user import AgentUser, AgentRoleEnum

            agent_user = await db.get(AgentUser, assigned_counsellor_id_str)
            if agent_user is None:
                db.add(AgentUser(id=assigned_counsellor_id_str, role=AgentRoleEnum.counselor))
                await db.flush()

            assignment = pkg.CaseAssignment(
                case_id=case_id,
                assigned_to=assigned_counsellor_id_str,
                assigned_by=None,
                assigned_at=datetime.now(),
                reassignment_reason=None,
                previous_assignee=None,
            )
            db.add(assignment)
            await db.flush()

            case = await db.get(case_cls, case_id)
            if case:
                case.assigned_to = assigned_counsellor_id_str  # type: ignore[assignment]
                case.status = status_enum.in_progress  # type: ignore[assignment]
                case.updated_at = datetime.now()  # type: ignore[assignment]
                db.add(case)
                await db.flush()

        state.setdefault("cma_context", {})["assigned_to"] = assigned_counsellor_id_str
        state.setdefault("cma_context", {})["assignment_id"] = str(assignment.id)
        state.setdefault("cma_context", {})["assignment_reason"] = "auto_assigned_lowest_workload"
        state.setdefault("cma_context", {})["assigned_workload"] = assigned_workload

        await pkg.publish_event(
            event_type=EventType.CASE_ASSIGNED,
            source_agent="cma",
            data={
                "case_id": str(case_id),
                "assigned_to": assigned_counsellor_id_str,
                "assigned_by": None,
                "is_reassignment": False,
                "previous_assignee": None,
            },
        )

        await _record_assignment_audit_and_attestation(
            db,
            state,
            case_id=str(case_id),
            assignment_id=str(assignment.id),
            assigned_counsellor_id_str=assigned_counsellor_id_str,
            assigned_workload=int(assigned_workload),
        )

        execution_path = state.get("execution_path", [])
        execution_path.append("auto_assign")
        state["execution_path"] = execution_path

        if execution_id:
            pkg.execution_tracker.complete_node(
                execution_id,
                "cma::auto_assign",
                metrics={
                    "assigned": True,
                    "counsellor_id": assigned_counsellor_id,
                    "workload": assigned_workload,
                    "total_counsellors": len(counsellors),
                },
            )

        logger.info(
            f"CMA auto-assigned case {case_id} to counsellor {assigned_counsellor_id} "
            f"(workload: {assigned_workload} active cases)"
        )

    except Exception as e:
        error_msg = f"Auto-assignment failed: {str(e)}"
        errors = state.get("errors", [])
        errors.append(error_msg)
        state["errors"] = errors
        logger.error(error_msg, exc_info=True)

        try:
            await db.rollback()
        except Exception:
            pass

        if execution_id:
            pkg.execution_tracker.fail_node(execution_id, "cma::auto_assign", str(e))

    return state
