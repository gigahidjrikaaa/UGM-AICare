"""Counselor appointments management and today's quick-actions endpoints."""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.database import get_async_db
from app.domains.mental_health.models import Appointment
from app.domains.mental_health.schemas.appointments import (
    AppointmentStatusUpdate,
    AppointmentUpdate,
    AppointmentWithUser,
)
from app.models.user import User

from .helpers import require_counselor

router = APIRouter()


@router.get("/appointments", response_model=List[AppointmentWithUser])
async def get_my_appointments(
    status: Optional[str] = Query(
        None, description="Filter by status: scheduled, completed, cancelled"
    ),
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """Get all appointments for the current counselor."""
    import app.domains.mental_health.routes.counselor as _counselor_pkg

    profile = await _counselor_pkg.get_counselor_profile(current_user, db)

    query = (
        select(Appointment)
        .options(
            joinedload(Appointment.user),
            joinedload(Appointment.counselor),
            joinedload(Appointment.appointment_type),
        )
        .filter(Appointment.counselor_id == profile.id)
    )

    if status:
        query = query.filter(Appointment.status == status)
    if start_date:
        query = query.filter(Appointment.appointment_datetime >= start_date)
    if end_date:
        query = query.filter(Appointment.appointment_datetime <= end_date)

    query = query.order_by(Appointment.appointment_datetime.desc())
    offset = (page - 1) * page_size
    query = query.offset(offset).limit(page_size)

    result = await db.execute(query)
    appointments = result.scalars().all()

    return [AppointmentWithUser.model_validate(appointment) for appointment in appointments]


@router.get("/appointments/count", response_model=int)
async def get_my_appointment_count(
    status: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """Return the number of appointments for the counselor, optionally filtered by status."""
    import app.domains.mental_health.routes.counselor as _counselor_pkg

    profile = await _counselor_pkg.get_counselor_profile(current_user, db)

    query = select(func.count(Appointment.id)).filter(Appointment.counselor_id == profile.id)

    if status:
        query = query.filter(Appointment.status == status)

    total = await db.scalar(query)
    return total or 0


@router.get("/appointments/{appointment_id}", response_model=AppointmentWithUser)
async def get_single_appointment(
    appointment_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """Retrieve a single appointment ensuring the counselor owns it."""
    import app.domains.mental_health.routes.counselor as _counselor_pkg

    profile = await _counselor_pkg.get_counselor_profile(current_user, db)

    query = (
        select(Appointment)
        .options(
            joinedload(Appointment.user),
            joinedload(Appointment.counselor),
            joinedload(Appointment.appointment_type),
        )
        .filter(
            Appointment.id == appointment_id,
            Appointment.counselor_id == profile.id,
        )
    )
    result = await db.execute(query)
    appointment = result.scalar_one_or_none()

    if appointment is None:
        raise HTTPException(
            status_code=404,
            detail="Appointment not found or you don't have access to it",
        )

    return AppointmentWithUser.model_validate(appointment)


@router.put("/appointments/{appointment_id}", response_model=AppointmentWithUser)
async def update_counselor_appointment(
    appointment_id: int,
    update_data: AppointmentUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """Counselor-owned appointment lifecycle: reschedule, complete, cancel, or mark no-show."""
    import app.domains.mental_health.routes.counselor as _counselor_pkg

    profile = await _counselor_pkg.get_counselor_profile(current_user, db)

    query = select(Appointment).filter(
        Appointment.id == appointment_id,
        Appointment.counselor_id == profile.id,
    )
    result = await db.execute(query)
    appointment = result.scalar_one_or_none()
    if appointment is None:
        raise HTTPException(
            status_code=404,
            detail="Appointment not found or you don't have access to it",
        )

    if appointment.status in {"completed", "cancelled"}:
        raise HTTPException(
            status_code=400,
            detail=f"Appointment is already {appointment.status}; no further changes allowed.",
        )

    updates = update_data.model_dump(exclude_unset=True)

    if "status" in updates and updates["status"] is not None:
        status_value = (
            updates["status"].value
            if hasattr(updates["status"], "value")
            else str(updates["status"])
        )
        if appointment.status != "scheduled" and status_value not in {"cancelled"}:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Cannot move an appointment from '{appointment.status}' "
                    f"to '{status_value}'."
                ),
            )
        appointment.status = status_value

    if updates.get("appointment_datetime") is not None:
        appointment.appointment_datetime = updates["appointment_datetime"]
        if "status" not in updates or updates["status"] is None:
            appointment.status = "moved"

    if updates.get("notes") is not None:
        appointment.notes = updates["notes"]

    appointment.updated_at = datetime.now()
    db.add(appointment)
    await db.commit()
    await db.refresh(appointment)

    fresh = (
        await db.execute(
            select(Appointment)
            .options(
                joinedload(Appointment.user),
                joinedload(Appointment.counselor),
                joinedload(Appointment.appointment_type),
            )
            .filter(Appointment.id == appointment_id)
        )
    ).scalar_one()

    return AppointmentWithUser.model_validate(fresh)


@router.put(
    "/appointments/{appointment_id}/status",
    response_model=AppointmentWithUser,
)
async def update_counselor_appointment_status(
    appointment_id: int,
    status_data: AppointmentStatusUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """Status-only variant (complete / cancel / no-show) for the console UI."""
    import app.domains.mental_health.routes.counselor as _counselor_pkg

    profile = await _counselor_pkg.get_counselor_profile(current_user, db)
    query = select(Appointment).filter(
        Appointment.id == appointment_id,
        Appointment.counselor_id == profile.id,
    )
    result = await db.execute(query)
    appointment = result.scalar_one_or_none()
    if appointment is None:
        raise HTTPException(
            status_code=404,
            detail="Appointment not found or you don't have access to it",
        )

    if appointment.status in {"completed", "cancelled"}:
        raise HTTPException(
            status_code=400,
            detail=f"Appointment is already {appointment.status}; no further changes allowed.",
        )

    new_status = (
        status_data.status.value
        if hasattr(status_data.status, "value")
        else str(status_data.status)
    )
    appointment.status = new_status
    appointment.updated_at = datetime.now()
    db.add(appointment)
    await db.commit()
    await db.refresh(appointment)

    fresh = (
        await db.execute(
            select(Appointment)
            .options(
                joinedload(Appointment.user),
                joinedload(Appointment.counselor),
                joinedload(Appointment.appointment_type),
            )
            .filter(Appointment.id == appointment_id)
        )
    ).scalar_one()

    return AppointmentWithUser.model_validate(fresh)


@router.get("/upcoming-today", response_model=List[AppointmentWithUser])
async def get_today_appointments(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """Return today's appointments for quick reference."""
    import app.domains.mental_health.routes.counselor as _counselor_pkg

    profile = await _counselor_pkg.get_counselor_profile(current_user, db)

    today = datetime.now().date()
    tomorrow = today + timedelta(days=1)

    query = (
        select(Appointment)
        .options(
            joinedload(Appointment.user),
            joinedload(Appointment.counselor),
            joinedload(Appointment.appointment_type),
        )
        .filter(
            Appointment.counselor_id == profile.id,
            Appointment.status == "scheduled",
            Appointment.appointment_datetime >= datetime.combine(today, datetime.min.time()),
            Appointment.appointment_datetime < datetime.combine(tomorrow, datetime.min.time()),
        )
        .order_by(Appointment.appointment_datetime)
    )

    result = await db.execute(query)
    appointments = result.scalars().all()

    return [AppointmentWithUser.model_validate(apt) for apt in appointments]
