"""Authenticated user appointment booking, update, notes, and cancellation endpoints."""
from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app import models
from app.database import get_async_db
from app.dependencies import get_current_active_user
from app.domains.mental_health.schemas import appointments as schemas
from app.domains.mental_health.services.personal_context import (
    invalidate_user_personal_context,
)

from .helpers import ensure_no_time_conflict

router = APIRouter()


@router.post("", response_model=schemas.Appointment, status_code=status.HTTP_201_CREATED)
async def create_appointment(
    appointment: schemas.AppointmentCreate,
    current_user: models.User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    """Create a new appointment for the authenticated user."""
    counselor_result = await db.execute(
        select(models.Counselor).where(models.Counselor.id == appointment.counselor_id)
    )
    counselor = counselor_result.scalar_one_or_none()
    if not counselor:
        raise HTTPException(status_code=404, detail="Counselor not found")
    if not counselor.is_available:
        raise HTTPException(status_code=400, detail="Counselor is not currently available")

    type_result = await db.execute(
        select(models.AppointmentType).where(
            models.AppointmentType.id == appointment.appointment_type_id
        )
    )
    appointment_type = type_result.scalar_one_or_none()
    if not appointment_type:
        raise HTTPException(status_code=404, detail="Appointment type not found")

    await ensure_no_time_conflict(
        db,
        user_id=current_user.id,
        new_start=appointment.appointment_datetime,
        duration_minutes=appointment_type.duration_minutes,
    )

    db_appointment = models.Appointment(
        user_id=current_user.id,
        counselor_id=appointment.counselor_id,
        appointment_type_id=appointment.appointment_type_id,
        appointment_datetime=appointment.appointment_datetime,
        notes=appointment.notes,
        status=appointment.status.value,
    )
    db.add(db_appointment)
    await db.commit()
    await db.refresh(db_appointment)

    await invalidate_user_personal_context(current_user.id)
    return db_appointment


@router.put("/{appointment_id}", response_model=schemas.Appointment)
async def update_appointment(
    appointment_id: int,
    appointment_update: schemas.AppointmentUpdate,
    current_user: models.User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    """Update an appointment (reschedule, change status, update notes)."""
    result = await db.execute(
        select(models.Appointment).where(
            and_(
                models.Appointment.id == appointment_id,
                models.Appointment.user_id == current_user.id,
            )
        )
    )
    db_appointment = result.scalar_one_or_none()
    if not db_appointment:
        raise HTTPException(
            status_code=404,
            detail="Appointment not found or you don't have access to it",
        )

    if db_appointment.status in ["completed", "cancelled"] and appointment_update.appointment_datetime:
        raise HTTPException(
            status_code=400,
            detail="Cannot reschedule completed or cancelled appointments",
        )

    if appointment_update.appointment_datetime:
        type_result = await db.execute(
            select(models.AppointmentType).where(
                models.AppointmentType.id == db_appointment.appointment_type_id
            )
        )
        appointment_type = type_result.scalar_one()
        await ensure_no_time_conflict(
            db,
            user_id=current_user.id,
            new_start=appointment_update.appointment_datetime,
            duration_minutes=appointment_type.duration_minutes,
            exclude_appointment_id=appointment_id,
        )

    if appointment_update.appointment_datetime is not None:
        db_appointment.appointment_datetime = appointment_update.appointment_datetime
    if appointment_update.notes is not None:
        db_appointment.notes = appointment_update.notes
    if appointment_update.status is not None:
        db_appointment.status = appointment_update.status.value
    db_appointment.updated_at = datetime.now()

    await db.commit()
    await db.refresh(db_appointment)
    await invalidate_user_personal_context(current_user.id)
    return db_appointment


@router.put("/{appointment_id}/notes", response_model=schemas.Appointment)
async def update_appointment_notes(
    appointment_id: int,
    notes_update: schemas.AppointmentNotesUpdate,
    current_user: models.User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    """Update only the notes for an appointment (pre-appointment information)."""
    result = await db.execute(
        select(models.Appointment).where(
            and_(
                models.Appointment.id == appointment_id,
                models.Appointment.user_id == current_user.id,
            )
        )
    )
    db_appointment = result.scalar_one_or_none()
    if not db_appointment:
        raise HTTPException(
            status_code=404,
            detail="Appointment not found or you don't have access to it",
        )

    db_appointment.notes = notes_update.notes
    db_appointment.updated_at = datetime.now()
    await db.commit()
    await db.refresh(db_appointment)
    return db_appointment


@router.delete("/{appointment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def cancel_appointment(
    appointment_id: int,
    current_user: models.User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    """Cancel an appointment (soft delete - sets status to 'cancelled')."""
    result = await db.execute(
        select(models.Appointment).where(
            and_(
                models.Appointment.id == appointment_id,
                models.Appointment.user_id == current_user.id,
            )
        )
    )
    db_appointment = result.scalar_one_or_none()
    if not db_appointment:
        raise HTTPException(
            status_code=404,
            detail="Appointment not found or you don't have access to it",
        )
    if db_appointment.status == "completed":
        raise HTTPException(status_code=400, detail="Cannot cancel a completed appointment")
    if db_appointment.status == "cancelled":
        raise HTTPException(status_code=400, detail="Appointment is already cancelled")

    db_appointment.status = "cancelled"
    db_appointment.updated_at = datetime.now()
    await db.commit()
    await invalidate_user_personal_context(current_user.id)
    return None
