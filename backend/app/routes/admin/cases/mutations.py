"""Case status workflow and assignment endpoints for admin case management.

# pyright: reportArgumentType=false, reportAttributeAccessIssue=false, reportGeneralTypeIssues=false
"""
from __future__ import annotations

import logging
import sys

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.models import CaseNote, CaseStatusEnum
from app.models import CaseAssignment
from app.models.agent_user import AgentUser
from app.schemas.admin.cases import CaseAssignmentUpdate, CaseStatusUpdate
from app.services.event_bus import EventType

from .helpers import _get_case_or_404

logger = logging.getLogger(__name__)

router = APIRouter()


@router.put("/{case_id}/status")
async def update_case_status(
    case_id: str,
    payload: CaseStatusUpdate,
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
):
    """Update case status with workflow validation."""
    pkg = sys.modules[__package__]
    try:
        case = await _get_case_or_404(db, case_id)

        valid_statuses = ["new", "in_progress", "resolved", "closed"]
        if payload.status not in valid_statuses:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}",
            )

        old_status = case.status.value

        if payload.status != "closed":
            valid_transitions = {
                "new": ["waiting", "in_progress"],
                "waiting": ["in_progress"],
                "in_progress": ["resolved"],
                "resolved": ["closed"],
                "closed": [],
            }

            if case.status.value == "closed":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Cannot change status of closed case",
                )

            if payload.status not in valid_transitions.get(case.status.value, []):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid transition from {case.status.value} to {payload.status}",
                )

        case.status = CaseStatusEnum[payload.status]  # type: ignore[assignment]

        if payload.note:
            note = CaseNote(
                case_id=case.id,
                note=f"Status changed to {payload.status}: {payload.note}",
                author_id=getattr(admin_user, "id", None),
            )
            db.add(note)

        await db.commit()
        await db.refresh(case)

        await pkg.publish_event(
            event_type=EventType.CASE_STATUS_CHANGED,
            source_agent="sda",
            data={
                "case_id": str(case.id),
                "old_status": old_status,
                "new_status": payload.status,
                "changed_by": getattr(admin_user, "id", None),
            },
        )

        logger.info(f"Case {case_id} status changed from {old_status} to {payload.status}")

        return {
            "case_id": str(case.id),
            "status": case.status.value,
            "message": f"Status updated to {payload.status}",
        }
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to update case status {case_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update case status: {str(e)}",
        )


@router.put("/{case_id}/assign")
async def assign_case(
    case_id: str,
    payload: CaseAssignmentUpdate,
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
):
    """Assign or reassign case to a counselor."""
    pkg = sys.modules[__package__]
    try:
        case = await _get_case_or_404(db, case_id)

        previous_assignee = case.assigned_to
        is_reassignment = previous_assignee is not None

        raw_assignee = (payload.assigned_to or "").strip()
        assignee_id: str | None
        if not raw_assignee or raw_assignee.lower() in {"unassigned", "none", "null"}:
            assignee_id = None
        else:
            from app.models.agent_user import ensure_agent_user

            await ensure_agent_user(db, raw_assignee)
            assignee_result = await db.execute(
                select(AgentUser).where(AgentUser.id == raw_assignee)
            )
            assignee_model = assignee_result.scalar_one_or_none()
            if assignee_model is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Unknown assignee '{raw_assignee}'",
                )
            assignee_id = assignee_model.id  # type: ignore[assignment]

        case.assigned_to = assignee_id

        assignment = CaseAssignment(
            case_id=case.id,
            assigned_to=assignee_id,
            assigned_by=getattr(admin_user, "id", None),
            previous_assignee=previous_assignee,
            reassignment_reason=payload.reason if is_reassignment else None,
        )
        db.add(assignment)

        action = "reassigned" if is_reassignment else "assigned"
        if assignee_id is None:
            action = "unassigned" if is_reassignment else "set to unassigned"
        target_label = assignee_id or "Unassigned"
        note_text = f"Case {action} to {target_label}"
        if payload.reason:
            note_text += f": {payload.reason}"

        note = CaseNote(
            case_id=case.id,
            note=note_text,
            author_id=getattr(admin_user, "id", None),
        )
        db.add(note)

        await db.commit()
        await db.refresh(case)

        await pkg.publish_event(
            event_type=EventType.CASE_ASSIGNED,
            source_agent="sda",
            data={
                "case_id": str(case.id),
                "assigned_to": assignee_id,
                "assigned_by": getattr(admin_user, "id", None),
                "is_reassignment": is_reassignment,
                "previous_assignee": previous_assignee,
            },
        )

        logger.info(f"Case {case_id} assigned to {target_label}")

        return {
            "case_id": str(case.id),
            "assigned_to": case.assigned_to,
            "message": f"Case {action} successfully",
        }
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to assign case {case_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to assign case: {str(e)}",
        )
