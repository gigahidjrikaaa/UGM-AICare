"""Case listing and notes endpoints for admin case management.

# pyright: reportArgumentType=false, reportAttributeAccessIssue=false, reportGeneralTypeIssues=false
"""
from __future__ import annotations

import logging
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.models import (
    Case,
    CaseNote,
    Conversation,
    TriageAssessment,
)
from app.models import CaseAssignment
from app.schemas.admin.cases import (
    CaseListItem,
    CaseListResponse,
    CaseNoteCreate,
    CaseNoteItem,
    CaseNotesListResponse,
    TriageAssessmentSummary,
)

from .helpers import _calculate_sla_status, _get_case_or_404, _to_note_item

logger = logging.getLogger(__name__)

router = APIRouter()


async def list_cases(
    status: str | None = Query(None, description="Filter by status (new, in_progress, resolved, closed)"),
    severity: str | None = Query(None, description="Filter by severity (low, med, high, critical)"),
    assigned_to: str | None = Query(None, description="Filter by assignee"),
    unassigned: bool | None = Query(None, description="Show only unassigned cases"),
    sla_breached: bool | None = Query(None, description="Show only SLA breached cases"),
    search: str | None = Query(None, description="Search in user_hash or summary"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    sort_by: str = Query("created_at", description="Sort field (created_at, updated_at, severity, sla_breach_at)"),
    sort_order: str = Query("desc", description="Sort order (asc, desc)"),
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
) -> CaseListResponse:
    """List all cases with comprehensive filtering, pagination, and sorting."""
    del admin_user
    try:
        stmt = select(Case)

        if status:
            stmt = stmt.where(Case.status == status)
        if severity:
            stmt = stmt.where(Case.severity == severity)
        if assigned_to:
            stmt = stmt.where(Case.assigned_to == assigned_to)
        if unassigned is True:
            stmt = stmt.where(Case.assigned_to.is_(None))
        if sla_breached is True:
            stmt = stmt.where(Case.sla_breach_at < datetime.utcnow())
        if search:
            search_pattern = f"%{search}%"
            stmt = stmt.where(
                or_(
                    Case.user_hash.ilike(search_pattern),
                    Case.summary_redacted.ilike(search_pattern),
                )
            )

        count_stmt = select(func.count()).select_from(stmt.subquery())
        total_result = await db.execute(count_stmt)
        total = total_result.scalar() or 0

        sort_column = getattr(Case, sort_by, Case.created_at)
        if sort_order == "asc":
            stmt = stmt.order_by(sort_column.asc())
        else:
            stmt = stmt.order_by(sort_column.desc())

        offset = (page - 1) * page_size
        stmt = stmt.offset(offset).limit(page_size)

        result = await db.execute(stmt)
        cases = result.scalars().all()

        case_ids = [case.id for case in cases]
        notes_count_map: dict[object, int] = {}
        assignments_count_map: dict[object, int] = {}
        session_to_user_id: dict[str, int] = {}
        triage_by_user: dict[int, TriageAssessment] = {}

        if case_ids:
            notes_rows = (
                await db.execute(
                    select(CaseNote.case_id, func.count())
                    .where(CaseNote.case_id.in_(case_ids))
                    .group_by(CaseNote.case_id)
                )
            ).all()
            notes_count_map = {case_id: int(count or 0) for case_id, count in notes_rows}

            assignments_rows = (
                await db.execute(
                    select(CaseAssignment.case_id, func.count())
                    .where(CaseAssignment.case_id.in_(case_ids))
                    .group_by(CaseAssignment.case_id)
                )
            ).all()
            assignments_count_map = {
                case_id: int(count or 0) for case_id, count in assignments_rows
            }

            session_ids = list({case.session_id for case in cases if case.session_id})
            if session_ids:
                conv_rows = (
                    await db.execute(
                        select(Conversation.session_id, func.min(Conversation.user_id))
                        .where(
                            Conversation.session_id.in_(session_ids),
                            Conversation.user_id.is_not(None),
                        )
                        .group_by(Conversation.session_id)
                    )
                ).all()
                session_to_user_id = {
                    str(session_id): int(user_id)
                    for session_id, user_id in conv_rows
                    if session_id is not None and user_id is not None
                }

            user_ids = list(set(session_to_user_id.values()))
            if user_ids:
                ranked = (
                    select(
                        TriageAssessment.id.label("triage_id"),
                        func.row_number()
                        .over(
                            partition_by=TriageAssessment.user_id,
                            order_by=(
                                TriageAssessment.created_at.desc(),
                                TriageAssessment.id.desc(),
                            ),
                        )
                        .label("rn"),
                    )
                    .where(TriageAssessment.user_id.in_(user_ids))
                    .subquery()
                )
                triage_rows = (
                    await db.execute(
                        select(TriageAssessment)
                        .join(ranked, TriageAssessment.id == ranked.c.triage_id)
                        .where(ranked.c.rn == 1)
                    )
                ).scalars().all()
                triage_by_user = {int(t.user_id): t for t in triage_rows if t.user_id is not None}

        case_items = []
        for case in cases:
            is_breached, minutes_until, sla_status = _calculate_sla_status(case.sla_breach_at)  # type: ignore[arg-type]

            notes_count = notes_count_map.get(case.id, 0)
            assignments_count = assignments_count_map.get(case.id, 0)

            latest_triage = None
            if case.session_id:  # type: ignore[truthy-bool]
                user_id = session_to_user_id.get(str(case.session_id))
                triage = triage_by_user.get(user_id) if user_id is not None else None
                if triage:
                    latest_triage = TriageAssessmentSummary(  # type: ignore[call-arg]
                        id=triage.id,
                        risk_score=triage.risk_score,
                        severity_level=triage.severity_level,
                        confidence_score=triage.confidence_score,
                        risk_factors=triage.risk_factors,
                        created_at=triage.created_at,
                    )

            case_items.append(
                CaseListItem(  # type: ignore[call-arg]
                    id=str(case.id),
                    status=str(case.status.value if hasattr(case.status, "value") else case.status),
                    severity=str(
                        case.severity.value if hasattr(case.severity, "value") else case.severity
                    ),
                    user_hash=str(case.user_hash),
                    session_id=case.session_id,
                    conversation_id=int(case.conversation_id) if case.conversation_id else None,
                    summary_redacted=str(case.summary_redacted) if case.summary_redacted else None,
                    assigned_to=str(case.assigned_to) if case.assigned_to else None,
                    created_at=case.created_at,
                    updated_at=case.updated_at,
                    sla_breach_at=case.sla_breach_at,
                    is_sla_breached=is_breached,
                    minutes_until_breach=minutes_until,
                    sla_status=sla_status,
                    notes_count=notes_count,
                    assignments_count=assignments_count,
                    latest_triage=latest_triage,
                )
            )

        return CaseListResponse(
            cases=case_items,
            total=total,
            page=page,
            page_size=page_size,
            has_next=(page * page_size) < total,
            has_prev=page > 1,
        )
    except Exception as e:
        logger.error(f"Failed to list cases: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve cases: {str(e)}",
        )


@router.get("/{case_id}/notes", response_model=CaseNotesListResponse)
async def list_notes(
    case_id: str,
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
) -> CaseNotesListResponse:
    del admin_user
    case = await _get_case_or_404(db, case_id)
    notes = (
        await db.execute(
            select(CaseNote)
            .where(CaseNote.case_id == case.id)
            .order_by(CaseNote.created_at.desc())
        )
    ).scalars().all()
    return CaseNotesListResponse(items=[_to_note_item(n) for n in notes])


@router.post("/{case_id}/notes", response_model=CaseNoteItem, status_code=status.HTTP_201_CREATED)
async def add_note(
    case_id: str,
    payload: CaseNoteCreate,
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
) -> CaseNoteItem:
    await _get_case_or_404(db, case_id)

    note = CaseNote(
        case_id=UUID(case_id),
        note=payload.note,
        author_id=getattr(admin_user, "id", None),
    )
    db.add(note)
    await db.commit()
    await db.refresh(note)
    return _to_note_item(note)
