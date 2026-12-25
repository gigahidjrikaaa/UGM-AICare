"""Conflict-detection helper for appointment booking and rescheduling."""
from __future__ import annotations

from datetime import datetime, timedelta
from typing import Optional

from fastapi import HTTPException
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app import models


async def ensure_no_time_conflict(
    db: AsyncSession,
    *,
    user_id: int,
    new_start: datetime,
    duration_minutes: int,
    exclude_appointment_id: Optional[int] = None,
) -> None:
    """Raise HTTP 409 if the user has an overlapping scheduled/moved appointment."""
    conditions = [
        models.Appointment.user_id == user_id,
        models.Appointment.status.in_(["scheduled", "moved"]),
    ]
    if exclude_appointment_id is not None:
        conditions.append(models.Appointment.id != exclude_appointment_id)

    stmt = (
        select(models.Appointment, models.AppointmentType)
        .join(
            models.AppointmentType,
            models.Appointment.appointment_type_id == models.AppointmentType.id,
        )
        .where(and_(*conditions))
    )
    rows = (await db.execute(stmt)).all()

    new_end = new_start + timedelta(minutes=duration_minutes)
    for existing, existing_type in rows:
        existing_start = existing.appointment_datetime
        existing_end = existing_start + timedelta(minutes=existing_type.duration_minutes)
        if not (new_end <= existing_start or new_start >= existing_end):
            raise HTTPException(
                status_code=409,
                detail="You already have an appointment scheduled at this time",
            )
