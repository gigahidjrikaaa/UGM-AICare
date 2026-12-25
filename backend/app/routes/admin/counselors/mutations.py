"""Mutation endpoints for admin counselor profile management."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.domains.mental_health.models import Counselor as CounselorProfile
from app.models.user import User
from app.schemas.counselor import (
    CounselorAvailabilityToggle,
    CounselorCreate,
    CounselorResponse,
    CounselorUpdate,
)

from .helpers import _prepare_counselor_display, require_admin

router = APIRouter()


async def create_counselor(
    counselor_data: CounselorCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_admin),
):
    """Create a new Counselor profile linked to a user.

    The user must exist and must have role 'counselor' or 'admin'.
    """
    user_query = select(User).filter(User.id == counselor_data.user_id)
    user_result = await db.execute(user_query)
    user = user_result.scalar_one_or_none()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.role not in ["counselor", "admin"]:
        raise HTTPException(
            status_code=400,
            detail=f"User must have 'counselor' or 'admin' role. Current role: {user.role}",
        )

    existing_query = select(CounselorProfile).filter(
        CounselorProfile.user_id == counselor_data.user_id
    )
    existing_result = await db.execute(existing_query)
    existing = existing_result.scalar_one_or_none()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Counselor profile already exists for this user",
        )

    counselor = CounselorProfile(
        user_id=counselor_data.user_id,
        name=counselor_data.name,
        specialization=counselor_data.specialization,
        image_url=counselor_data.image_url,
        is_available=counselor_data.is_available,
        bio=counselor_data.bio,
        years_of_experience=counselor_data.years_of_experience,
        languages=counselor_data.languages,
        consultation_fee=counselor_data.consultation_fee,
        education=counselor_data.education,
        certifications=counselor_data.certifications,
        availability_schedule=counselor_data.availability_schedule,
    )

    db.add(counselor)
    await db.commit()
    await db.refresh(counselor)
    await db.refresh(counselor, ["user"])

    counselor = _prepare_counselor_display(counselor)
    return CounselorResponse.model_validate(counselor)


@router.put("/{counselor_id}", response_model=CounselorResponse)
async def update_counselor(
    counselor_id: int,
    counselor_data: CounselorUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_admin),
):
    """Update an existing Counselor profile."""
    query = select(CounselorProfile).filter(CounselorProfile.id == counselor_id)
    result = await db.execute(query)
    counselor = result.scalar_one_or_none()

    if not counselor:
        raise HTTPException(status_code=404, detail="Counselor not found")

    update_data = counselor_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(counselor, field, value)

    await db.commit()
    await db.refresh(counselor)
    await db.refresh(counselor, ["user"])

    counselor = _prepare_counselor_display(counselor)
    return CounselorResponse.model_validate(counselor)


@router.patch("/{counselor_id}/availability", response_model=CounselorResponse)
async def toggle_availability(
    counselor_id: int,
    availability: CounselorAvailabilityToggle,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_admin),
):
    """Toggle counselor availability status."""
    query = select(CounselorProfile).filter(CounselorProfile.id == counselor_id)
    result = await db.execute(query)
    counselor = result.scalar_one_or_none()

    if not counselor:
        raise HTTPException(status_code=404, detail="Counselor not found")

    counselor.is_available = availability.is_available
    await db.commit()
    await db.refresh(counselor)
    await db.refresh(counselor, ["user"])

    counselor = _prepare_counselor_display(counselor)
    return CounselorResponse.model_validate(counselor)


@router.delete("/{counselor_id}", status_code=204)
async def delete_counselor(
    counselor_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_admin),
):
    """Delete a Counselor profile.

    Note: This does not delete the associated user account, only the Counselor profile.
    All appointments with this counselor will remain but reference will be removed.
    """
    query = select(CounselorProfile).filter(CounselorProfile.id == counselor_id)
    result = await db.execute(query)
    counselor = result.scalar_one_or_none()

    if not counselor:
        raise HTTPException(status_code=404, detail="Counselor not found")

    await db.delete(counselor)
    await db.commit()

    return None
