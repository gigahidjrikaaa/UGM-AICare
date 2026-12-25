"""Read-only query endpoints for admin counselor management."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload

from app.database import get_async_db
from app.domains.mental_health.models import Appointment, Counselor as CounselorProfile
from app.models.user import User
from app.schemas.counselor import (
    CounselorListItem,
    CounselorListResponse,
    CounselorResponse,
    CounselorStats,
)

from .helpers import (
    _ensure_counselor_profiles,
    _prepare_counselor_display,
    require_admin,
)

router = APIRouter()


async def list_counselors(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1),
    search: Optional[str] = None,
    is_available: Optional[bool] = None,
    specialization: Optional[str] = None,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_admin),
):
    """List all counselors with pagination and filters."""
    await _ensure_counselor_profiles(db)

    max_page_size = 100
    effective_page_size = min(page_size, max_page_size)

    query = select(CounselorProfile).options(selectinload(CounselorProfile.user))

    if search:
        query = query.filter(
            or_(
                CounselorProfile.name.ilike(f"%{search}%"),
                CounselorProfile.specialization.ilike(f"%{search}%"),
            )
        )

    if is_available is not None:
        query = query.filter(CounselorProfile.is_available == is_available)

    if specialization:
        query = query.filter(CounselorProfile.specialization.ilike(f"%{specialization}%"))

    count_query = select(func.count()).select_from(query.subquery())
    total = await db.scalar(count_query)

    offset = (page - 1) * effective_page_size
    query = query.order_by(CounselorProfile.name).offset(offset).limit(effective_page_size)

    result = await db.execute(query)
    counselors = [_prepare_counselor_display(profile) for profile in result.scalars().all()]

    total_pages = (total + effective_page_size - 1) // effective_page_size

    return CounselorListResponse(
        counselors=[CounselorListItem.model_validate(p) for p in counselors],
        total=total,
        page=page,
        page_size=effective_page_size,
        total_pages=total_pages,
    )


@router.get("/{counselor_id}", response_model=CounselorResponse)
async def get_counselor(
    counselor_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_admin),
):
    """Get detailed information about a specific counselor."""
    query = (
        select(CounselorProfile)
        .options(joinedload(CounselorProfile.user))
        .filter(CounselorProfile.id == counselor_id)
    )

    result = await db.execute(query)
    counselor = result.scalar_one_or_none()

    if not counselor:
        raise HTTPException(status_code=404, detail="Counselor not found")

    counselor = _prepare_counselor_display(counselor)
    return CounselorResponse.model_validate(counselor)


@router.get("/{counselor_id}/stats", response_model=CounselorStats)
async def get_counselor_stats(
    counselor_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_admin),
):
    """Get statistics for a specific counselor."""
    counselor_query = select(CounselorProfile).filter(CounselorProfile.id == counselor_id)
    counselor_result = await db.execute(counselor_query)
    counselor = counselor_result.scalar_one_or_none()

    if not counselor:
        raise HTTPException(status_code=404, detail="Counselor not found")

    total_appointments_query = select(func.count(Appointment.id)).filter(
        Appointment.counselor_id == counselor_id
    )
    total_appointments = await db.scalar(total_appointments_query) or 0

    upcoming_appointments_query = select(func.count(Appointment.id)).filter(
        Appointment.counselor_id == counselor_id,
        Appointment.status == "scheduled",
    )
    upcoming_appointments = await db.scalar(upcoming_appointments_query) or 0

    completed_appointments_query = select(func.count(Appointment.id)).filter(
        Appointment.counselor_id == counselor_id,
        Appointment.status == "completed",
    )
    completed_appointments = await db.scalar(completed_appointments_query) or 0

    cancelled_appointments_query = select(func.count(Appointment.id)).filter(
        Appointment.counselor_id == counselor_id,
        Appointment.status == "cancelled",
    )
    cancelled_appointments = await db.scalar(cancelled_appointments_query) or 0

    total_patients_query = select(func.count(func.distinct(Appointment.user_id))).filter(
        Appointment.counselor_id == counselor_id
    )
    total_patients = await db.scalar(total_patients_query) or 0

    return CounselorStats(
        total_appointments=total_appointments,
        upcoming_appointments=upcoming_appointments,
        completed_appointments=completed_appointments,
        cancelled_appointments=cancelled_appointments,
        total_patients=total_patients,
        average_rating=counselor.rating or 0.0,
        total_reviews=counselor.total_reviews or 0,
    )
