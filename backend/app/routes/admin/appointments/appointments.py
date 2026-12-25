"""Appointment CRUD endpoints for the admin panel."""
from __future__ import annotations

import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.models import Appointment
from app.models import User
from app.schemas.admin.appointments import AppointmentResponse, AppointmentUpdate

from .helpers import _map_counselor, _map_user

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/appointments", response_model=List[AppointmentResponse])
async def get_appointments(
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> List[AppointmentResponse]:
    """Return all appointments ordered by datetime desc."""
    logger.info("Admin %s requesting appointments list", admin_user.id)

    result = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.user).selectinload(User.profile),
            selectinload(Appointment.counselor),
            selectinload(Appointment.appointment_type),
        )
        .order_by(desc(Appointment.appointment_datetime))
    )

    appointments = []
    for appointment in result.scalars().all():
        if not appointment.user or not appointment.counselor:
            logger.warning("Appointment %s missing related user or counselor", appointment.id)
            continue

        appointments.append(
            AppointmentResponse(
                id=appointment.id,
                user=_map_user(appointment.user),
                counselor=_map_counselor(appointment.counselor),
                appointment_type=(
                    appointment.appointment_type.name if appointment.appointment_type else None
                ),
                appointment_datetime=appointment.appointment_datetime,
                notes=appointment.notes,
                status=appointment.status,
                created_at=appointment.created_at,
            )
        )

    return appointments


@router.get("/appointments/{appointment_id}", response_model=AppointmentResponse)
async def get_appointment(
    appointment_id: int,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> AppointmentResponse:
    """Fetch a single appointment with relationships."""
    logger.info("Admin %s requesting appointment %s", admin_user.id, appointment_id)

    result = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.user).selectinload(User.profile),
            selectinload(Appointment.counselor),
            selectinload(Appointment.appointment_type),
        )
        .filter(Appointment.id == appointment_id)
    )
    appointment = result.scalar_one_or_none()
    if not appointment or not appointment.user or not appointment.counselor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")

    return AppointmentResponse(
        id=appointment.id,
        user=_map_user(appointment.user),
        counselor=_map_counselor(appointment.counselor),
        appointment_type=(appointment.appointment_type.name if appointment.appointment_type else None),
        appointment_datetime=appointment.appointment_datetime,
        notes=appointment.notes,
        status=appointment.status,
        created_at=appointment.created_at,
    )


@router.put("/appointments/{appointment_id}", response_model=AppointmentResponse)
async def update_appointment(
    appointment_id: int,
    appointment_data: AppointmentUpdate,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> AppointmentResponse:
    """Update an appointment's status."""
    logger.info(
        "Admin %s updating appointment %s status to %s",
        admin_user.id,
        appointment_id,
        appointment_data.status,
    )

    result = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.user).selectinload(User.profile),
            selectinload(Appointment.counselor),
            selectinload(Appointment.appointment_type),
        )
        .filter(Appointment.id == appointment_id)
    )
    db_appointment = result.scalar_one_or_none()
    if not db_appointment or not db_appointment.user or not db_appointment.counselor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")

    db_appointment.status = appointment_data.status
    db.add(db_appointment)
    await db.commit()
    await db.refresh(db_appointment)

    return AppointmentResponse(
        id=db_appointment.id,
        user=_map_user(db_appointment.user),
        counselor=_map_counselor(db_appointment.counselor),
        appointment_type=(
            db_appointment.appointment_type.name if db_appointment.appointment_type else None
        ),
        appointment_datetime=db_appointment.appointment_datetime,
        notes=db_appointment.notes,
        status=db_appointment.status,
        created_at=db_appointment.created_at,
    )


@router.delete("/appointments/{appointment_id}", status_code=status.HTTP_200_OK)
async def delete_appointment(
    appointment_id: int,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> dict[str, str]:
    """Delete an appointment."""
    logger.info("Admin %s deleting appointment %s", admin_user.id, appointment_id)

    result = await db.execute(select(Appointment).filter(Appointment.id == appointment_id))
    db_appointment = result.scalar_one_or_none()
    if not db_appointment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")

    await db.delete(db_appointment)
    await db.commit()
    return {"detail": "deleted"}
