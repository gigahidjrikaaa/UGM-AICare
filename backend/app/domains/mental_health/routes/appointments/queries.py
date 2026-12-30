"""Authenticated user appointment query and statistics endpoints."""
from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import and_, case, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app import models
from app.database import get_async_db
from app.dependencies import get_current_active_user
from app.domains.mental_health.models import Appointment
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
    query = select(Appointment).where(Appointment.user_id == current_user.id)

    if status_filter:
        query = query.where(Appointment.status == status_filter)
    if upcoming_only:
        query = query.where(Appointment.appointment_datetime >= datetime.now())
    if past_only:
        query = query.where(Appointment.appointment_datetime < datetime.now())

    query = query.order_by(Appointment.appointment_datetime.desc()).limit(limit).offset(offset)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/my-appointments/stats", response_model=schemas.AppointmentStats)
async def get_my_appointment_stats(
    current_user: models.User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    """Get appointment statistics for the authenticated user."""
    now = datetime.now()
    stats_row = (
        await db.execute(
            select(
                func.count(Appointment.id).label("total"),
                func.coalesce(
                    func.sum(case((Appointment.status == "completed", 1), else_=0)), 0
                ).label("completed"),
                func.coalesce(
                    func.sum(case((Appointment.status == "cancelled", 1), else_=0)), 0
                ).label("cancelled"),
                func.coalesce(
                    func.sum(case((Appointment.status == "moved", 1), else_=0)), 0
                ).label("moved"),
                func.coalesce(
                    func.sum(case((Appointment.status == "no_show", 1), else_=0)), 0
                ).label("no_show"),
                func.coalesce(
                    func.sum(
                        case(
                            (
                                and_(
                                    Appointment.status.in_(["scheduled", "moved"]),
                                    Appointment.appointment_datetime >= now,
                                ),
                                1,
                            ),
                            else_=0,
                        )
                    ),
                    0,
                ).label("upcoming"),
            ).where(Appointment.user_id == current_user.id)
        )
    ).one()

    return schemas.AppointmentStats(
        total_appointments=int(stats_row.total or 0),
        upcoming_count=int(stats_row.upcoming or 0),
        completed_count=int(stats_row.completed or 0),
        cancelled_count=int(stats_row.cancelled or 0),
        moved_count=int(stats_row.moved or 0),
        no_show_count=int(stats_row.no_show or 0),
    )


@router.get("/{appointment_id}", response_model=schemas.Appointment)
async def get_appointment(
    appointment_id: int,
    current_user: models.User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    """Get a single appointment by ID (owner only)."""
    result = await db.execute(
        select(Appointment).where(
            and_(
                Appointment.id == appointment_id,
                Appointment.user_id == current_user.id,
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
