"""Counselor case listing and statistics endpoints."""

from __future__ import annotations

from datetime import datetime
from typing import Optional, cast

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.agents.cma.schemas import (
    CMACase as SDACase,
    CMAListCasesResponse as SDAListCasesResponse,
)
from app.database import get_async_db
from app.domains.mental_health.models import (
    Case,
    CaseSeverityEnum,
    CaseStatusEnum,
    Conversation,
    Counselor as CounselorProfile,
)
from app.models.user import User

from .helpers import require_counselor

router = APIRouter()


@router.get("/cases", response_model=SDAListCasesResponse)
async def get_my_cases(
    status: Optional[str] = Query(
        None, description="Filter by status: new, in_progress, waiting, resolved, closed"
    ),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """Get all cases assigned to the current counselor."""
    profile_query = select(CounselorProfile).where(CounselorProfile.user_id == current_user.id)
    profile_result = await db.execute(profile_query)
    profile = profile_result.scalar_one_or_none()

    if not profile:
        return SDAListCasesResponse(cases=[])

    counselor_id_str = str(profile.id)
    query = select(Case).where(Case.assigned_to == counselor_id_str).order_by(Case.created_at.desc())

    if status:
        try:
            status_enum = CaseStatusEnum(status)
            query = query.where(Case.status == status_enum)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid status filter")

    result = await db.execute(query)
    cases = result.scalars().all()

    conversation_ids = {c.conversation_id for c in cases if getattr(c, "conversation_id", None)}
    session_ids = {c.session_id for c in cases if getattr(c, "session_id", None)}

    conversation_user_by_id: dict[int, int] = {}
    conversation_user_by_session: dict[str, int] = {}
    if conversation_ids or session_ids:
        conv_stmt = select(Conversation.id, Conversation.user_id, Conversation.session_id)
        filters = []
        if conversation_ids:
            filters.append(Conversation.id.in_(conversation_ids))
        if session_ids:
            filters.append(Conversation.session_id.in_(session_ids))
        conv_stmt = conv_stmt.where(or_(*filters))
        conv_rows = (await db.execute(conv_stmt)).all()
        for conv_id, user_id, sess_id in conv_rows:
            conversation_user_by_id[int(conv_id)] = int(user_id)
            if sess_id:
                conversation_user_by_session[str(sess_id)] = int(user_id)

    user_ids: set[int] = set(conversation_user_by_id.values()) | set(
        conversation_user_by_session.values()
    )
    users_by_id: dict[int, User] = {}
    if user_ids:
        user_rows = (
            await db.execute(
                select(User).options(joinedload(User.profile)).where(User.id.in_(user_ids))
            )
        ).scalars().all()
        users_by_id = {u.id: u for u in user_rows}

    payload: list[SDACase] = []
    for case in cases:
        created_at = cast(datetime, case.created_at)
        updated_at = cast(datetime, case.updated_at)
        status_val = case.status.value if isinstance(case.status, CaseStatusEnum) else "new"
        severity_val = case.severity.value if isinstance(case.severity, CaseSeverityEnum) else "low"

        linked_user_id: int | None = None
        if case.conversation_id and int(case.conversation_id) in conversation_user_by_id:
            linked_user_id = conversation_user_by_id[int(case.conversation_id)]
        elif case.session_id and str(case.session_id) in conversation_user_by_session:
            linked_user_id = conversation_user_by_session[str(case.session_id)]

        user_obj: User | None = users_by_id.get(linked_user_id) if linked_user_id else None
        user_phone = None
        if user_obj:
            if user_obj.profile:
                user_phone = user_obj.profile.phone or user_obj.profile.alternate_phone
            else:
                user_phone = user_obj.phone or user_obj.alternate_phone

        payload.append(
            SDACase(
                id=str(case.id),
                created_at=created_at,
                updated_at=updated_at,
                status=status_val,  # type: ignore[arg-type]
                severity=severity_val,  # type: ignore[arg-type]
                assigned_to=str(case.assigned_to) if case.assigned_to else None,
                user_hash=str(case.user_hash) if case.user_hash else "",
                session_id=str(case.session_id) if case.session_id else None,
                summary_redacted=str(case.summary_redacted) if case.summary_redacted else None,
                sla_breach_at=cast(datetime | None, case.sla_breach_at),
                user_email=user_obj.email if user_obj else None,
                user_phone=user_phone,
                telegram_username=(
                    user_obj.profile.telegram_username
                    if (user_obj and user_obj.profile)
                    else None
                ),
                user_id=linked_user_id,
                resolution_notes=case.resolution_notes,
                resolved_at=cast(datetime | None, case.resolved_at),
            )
        )

    return SDAListCasesResponse(cases=payload)


@router.get("/cases/stats")
async def get_my_case_stats(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """Get case statistics for the current counselor."""
    profile_query = select(CounselorProfile).where(CounselorProfile.user_id == current_user.id)
    profile_result = await db.execute(profile_query)
    profile = profile_result.scalar_one_or_none()

    if not profile:
        return {
            "total_cases": 0,
            "open_cases": 0,
            "in_progress_cases": 0,
            "resolved_cases": 0,
            "closed_cases": 0,
            "critical_cases": 0,
            "high_priority_cases": 0,
        }

    counselor_id_str = str(profile.id)

    total = await db.scalar(select(func.count(Case.id)).where(Case.assigned_to == counselor_id_str)) or 0
    open_cases = (
        await db.scalar(
            select(func.count(Case.id)).where(
                Case.assigned_to == counselor_id_str,
                Case.status == CaseStatusEnum.new,
            )
        )
        or 0
    )
    in_progress = (
        await db.scalar(
            select(func.count(Case.id)).where(
                Case.assigned_to == counselor_id_str,
                Case.status == CaseStatusEnum.in_progress,
            )
        )
        or 0
    )
    resolved = (
        await db.scalar(
            select(func.count(Case.id)).where(
                Case.assigned_to == counselor_id_str,
                Case.status == CaseStatusEnum.resolved,
            )
        )
        or 0
    )
    closed = (
        await db.scalar(
            select(func.count(Case.id)).where(
                Case.assigned_to == counselor_id_str,
                Case.status == CaseStatusEnum.closed,
            )
        )
        or 0
    )
    critical = (
        await db.scalar(
            select(func.count(Case.id)).where(
                Case.assigned_to == counselor_id_str,
                Case.severity == CaseSeverityEnum.critical,
                Case.status.notin_([CaseStatusEnum.closed, CaseStatusEnum.resolved]),
            )
        )
        or 0
    )
    high = (
        await db.scalar(
            select(func.count(Case.id)).where(
                Case.assigned_to == counselor_id_str,
                Case.severity == CaseSeverityEnum.high,
                Case.status.notin_([CaseStatusEnum.closed, CaseStatusEnum.resolved]),
            )
        )
        or 0
    )

    return {
        "total_cases": total,
        "open_cases": open_cases,
        "in_progress_cases": in_progress,
        "resolved_cases": resolved,
        "closed_cases": closed,
        "critical_cases": critical,
        "high_priority_cases": high,
    }
