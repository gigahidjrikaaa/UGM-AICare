"""Public (unauthenticated) counselor and appointment-type listing endpoints."""
from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app import models
from app.database import get_async_db
from app.domains.mental_health.schemas import appointments as schemas

router = APIRouter()


@router.get("/counselors", response_model=List[schemas.CounselorPublicProfile])
async def get_counselors(
    available_only: bool = Query(False, description="Filter only available counselors"),
    db: AsyncSession = Depends(get_async_db),
):
    """Get all counselors with their public profiles, optionally filtered by availability."""
    query = select(models.Counselor)
    if available_only:
        query = query.where(models.Counselor.is_available == True)

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/counselors/{counselor_id}", response_model=schemas.CounselorPublicProfile)
async def get_counselor(
    counselor_id: int,
    db: AsyncSession = Depends(get_async_db),
):
    """Get a single counselor's public profile by ID."""
    result = await db.execute(
        select(models.Counselor).where(models.Counselor.id == counselor_id)
    )
    counselor = result.scalar_one_or_none()
    if not counselor:
        raise HTTPException(status_code=404, detail="Counselor not found")
    return counselor


@router.get("/appointment-types", response_model=List[schemas.AppointmentType])
async def get_appointment_types(db: AsyncSession = Depends(get_async_db)):
    """Get all available appointment types."""
    result = await db.execute(select(models.AppointmentType))
    return result.scalars().all()


@router.get("/appointment-types/{type_id}", response_model=schemas.AppointmentType)
async def get_appointment_type(
    type_id: int,
    db: AsyncSession = Depends(get_async_db),
):
    """Get a single appointment type by ID."""
    result = await db.execute(
        select(models.AppointmentType).where(models.AppointmentType.id == type_id)
    )
    appointment_type = result.scalar_one_or_none()
    if not appointment_type:
        raise HTTPException(status_code=404, detail="Appointment type not found")
    return appointment_type
