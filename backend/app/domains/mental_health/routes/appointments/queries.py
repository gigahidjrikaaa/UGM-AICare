"""Authenticated user appointment query and statistics endpoints."""
from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app import models
from app.database import get_async_db
from app.dependencies import get_current_active_user
from app.domains.mental_health.schemas import appointments as schemas

router = APIRouter()


@router.get("/my-appointments", response_model=List[schemas.Appointment])
async def get_my_appointments(
    status_filter: Optional[str] = Query(
        None,
        description="Filter by status: scheduled, completed, cancelled, moved, no_show",
    ),
    upcoming_only: bool = Query(False, description="Show only upcoming appointments"),
    past_only: bool = Query(False, description="Show only past appointments"),
    limit: int = Query(100, ge=1, le=500, description="Maximum number of appointments to return"),
    offset: int = Query(0, ge=0, description="Number of appointments to skip"),
    current_user: models.User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    """Get all appointments for the authenticated user."""
    query = select(models.Appointment).where(models.Appointment.user_id == current_user.id)

    if status_filter:
        query = query.where(models.Appointment.status == status_filter)
    if upcoming_only:
        query = query.where(models.Appointment.appointment_datetime >= datetime.now())
    if past_only:
        query = query.where(models.Appointment.appointment_datetime < datetime.now())

    query = query.order_by(models.Appointment.appointment_datetime.desc()).limit(limit).offset(offset)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/my-appointments/stats", response_model=schemas.AppointmentStats)
async def get_my_appointment_stats(
    current_user: models.User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    """Get appointment statistics for the authenticated user."""
    base_query = select(models.Appointment).where(models.Appointment.user_id == current_user.id)

    total_result = await db.execute(select(func.count()).select_from(base_query.subquery()))
    total = total_result.scalar() or 0

    status_counts = {}
    for status_value in ["scheduled", "completed", "cancelled", "moved", "no_show"]:
        count_result = await db.execute(
            select(func.count()).select_from(
                base_query.where(models.Appointment.status == status_value).subquery()
            )
        )
        status_counts[status_value] = count_result.scalar() or 0

    upcoming_result = await db.execute(
        select(func.count()).select_from(
            base_query.where(
                and_(
                    models.Appointment.status.in_(["scheduled", "moved"]),
                    models.Appointment.appointment_datetime >= datetime.now(),
                )
            ).subquery()
        )
    )
    upcoming = upcoming_result.scalar() or 0

    return schemas.AppointmentStats(
        total_appointments=total,
        upcoming_count=upcoming,
        completed_count=status_counts["completed"],
        cancelled_count=status_counts["cancelled"],
        moved_count=status_counts["moved"],
        no_show_count=status_counts["no_show"],
    )


@router.get("/{appointment_id}", response_model=schemas.Appointment)
async def get_appointment(
    appointment_id: int,
    current_user: models.User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    """Get a single appointment by ID (owner only)."""
    result = await db.execute(
        select(models.Appointment).where(
            and_(
                models.Appointment.id == appointment_id,
                models.Appointment.user_id == current_user.id,
            )
        )
    )
    appointment = result.scalar_one_or_none()
    if not appointment:
        raise HTTPException(
            status_code=404,
            detail="Appointment not found or you don't have access to it",
        )
    return appointment
