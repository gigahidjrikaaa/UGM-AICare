"""Case detail and conversation endpoints for admin case management.

# pyright: reportArgumentType=false, reportAttributeAccessIssue=false, reportGeneralTypeIssues=false
"""
from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.models import (
    CaseNote,
    Conversation,
    TriageAssessment,
)
from app.models import CaseAssignment
from app.schemas.admin.cases import (
    CaseAssignmentSummary,
    CaseDetailResponse,
    ConversationMessageSummary,
    TriageAssessmentSummary,
)

from .helpers import _calculate_sla_status, _get_case_or_404, _to_note_item

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/{case_id}", response_model=CaseDetailResponse)
async def get_case_detail(
    case_id: str,
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
) -> CaseDetailResponse:
    """Get comprehensive case details with all related data."""
    del admin_user
    try:
        case = await _get_case_or_404(db, case_id)
        is_breached, minutes_until, sla_status = _calculate_sla_status(case.sla_breach_at)  # type: ignore[arg-type]

        notes_result = await db.execute(
            select(CaseNote)
            .where(CaseNote.case_id == case.id)
            .order_by(CaseNote.created_at.desc())
        )
        notes = [_to_note_item(n) for n in notes_result.scalars().all()]

        assignments_result = await db.execute(
            select(CaseAssignment)
            .options(selectinload(CaseAssignment.assignee))
            .where(CaseAssignment.case_id == case.id)
            .order_by(CaseAssignment.assigned_at.desc())
        )
        assignments = [
            CaseAssignmentSummary(  # type: ignore[call-arg]
                id=str(a.id),
                assigned_to=a.assigned_to,
                assigned_by=a.assigned_by,
                assigned_at=a.assigned_at,
                previous_assignee=a.previous_assignee,
                reassignment_reason=a.reassignment_reason,
                assignee_role=a.assignee.role if a.assignee else None,
            )
            for a in assignments_result.scalars().all()
        ]

        triage_assessments = []
        if case.session_id:  # type: ignore[truthy-bool]
            user_id = (
                await db.execute(
                    select(Conversation.user_id)
                    .where(Conversation.session_id == case.session_id)
                    .limit(1)
                )
            ).scalar_one_or_none()

            if user_id:
                triage_result = await db.execute(
                    select(TriageAssessment)
                    .where(TriageAssessment.user_id == user_id)
                    .order_by(TriageAssessment.created_at.desc())
                )
                triage_assessments = [
                    TriageAssessmentSummary(
                        id=t.id,
                        risk_score=t.risk_score,
                        severity_level=t.severity_level,
                        confidence_score=t.confidence_score,
                        risk_factors=t.risk_factors,
                        created_at=t.created_at,
                    )
                    for t in triage_result.scalars().all()
                ]

        conversation_preview = None
        if case.conversation_id:  # type: ignore[truthy-bool]
            try:
                conv_result = await db.execute(
                    select(Conversation)
                    .where(Conversation.conversation_id == case.conversation_id)
                    .order_by(Conversation.timestamp.asc())
                    .limit(5)
                )
                conversations = conv_result.scalars().all()

                conversation_preview = []
                for conv in conversations:
                    conversation_preview.append(
                        ConversationMessageSummary(
                            id=f"{conv.id}-user",
                            role="user",
                            content=conv.message,
                            timestamp=conv.timestamp,
                        )
                    )
                    conversation_preview.append(
                        ConversationMessageSummary(
                            id=f"{conv.id}-assistant",
                            role="assistant",
                            content=conv.response,
                            timestamp=conv.timestamp,
                        )
                    )
            except Exception as e:
                logger.warning(f"Failed to fetch conversation for case {case_id}: {e}")

        return CaseDetailResponse(  # type: ignore[call-arg]
            id=str(case.id),
            status=case.status.value,
            severity=case.severity.value,
            user_hash=case.user_hash,
            session_id=case.session_id,
            conversation_id=case.conversation_id,
            summary_redacted=case.summary_redacted,
            assigned_to=case.assigned_to,
            created_at=case.created_at,
            updated_at=case.updated_at,
            sla_breach_at=case.sla_breach_at,
            is_sla_breached=is_breached,
            minutes_until_breach=minutes_until,
            sla_status=sla_status,
            notes=notes,
            assignments=assignments,
            triage_assessments=triage_assessments,
            conversation_preview=conversation_preview,
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get case detail {case_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve case details: {str(e)}",
        )


@router.get("/{case_id}/conversation")
async def get_case_conversation(
    case_id: str,
    limit: int = Query(50, ge=1, le=200, description="Max messages to return"),
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
):
    """Retrieve the conversation that triggered this case."""
    del admin_user
    try:
        case = await _get_case_or_404(db, case_id)

        if not case.conversation_id:  # type: ignore[truthy-bool]
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No conversation linked to this case",
            )

        conv_result = await db.execute(
            select(Conversation)
            .where(Conversation.conversation_id == case.conversation_id)
            .order_by(Conversation.timestamp.asc())
            .limit(limit)
        )
        conversations = conv_result.scalars().all()

        if not conversations:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found",
            )

        messages = []
        for conv in conversations:
            messages.append(
                {
                    "id": f"{conv.id}-user",
                    "role": "user",
                    "content": conv.message,
                    "timestamp": conv.timestamp.isoformat(),
                }
            )
            messages.append(
                {
                    "id": f"{conv.id}-assistant",
                    "role": "assistant",
                    "content": conv.response,
                    "timestamp": conv.timestamp.isoformat(),
                }
            )

        return {
            "case_id": str(case.id),
            "conversation_id": case.conversation_id,
            "messages": messages,
            "total_messages": len(messages),
            "conversation_created_at": (
                conversations[0].timestamp.isoformat() if conversations else None
            ),
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get conversation for case {case_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve conversation: {str(e)}",
        )
