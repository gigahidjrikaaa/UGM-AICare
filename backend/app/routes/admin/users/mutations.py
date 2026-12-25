"""Mutation endpoints for admin user management."""
from __future__ import annotations

import logging
import sys
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.role_utils import normalize_role as _normalize_role
from app.database import get_async_db
from app.dependencies import get_admin_user
from app.models import User, UserProfile
from app.routes.admin.utils import decrypt_user_email
from app.schemas.admin import (
    AdminCreateUserRequest,
    AdminCreateUserResponse,
    AdminUpdateUserRequest,
)
from app.services.user_normalization import (
    ensure_user_normalized_tables,
    set_checkins_opt_in,
)

from .helpers import _ensure_admin_only

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/users", response_model=AdminCreateUserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    payload: AdminCreateUserRequest,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> AdminCreateUserResponse:
    """Create a new user (user/counselor/admin) for manual provisioning."""
    _ensure_admin_only(admin_user)
    pkg = sys.modules[__package__]

    requested_role = _normalize_role(payload.role)
    if requested_role not in {"user", "counselor", "admin", "peer_supporter"}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid role. Allowed: user, counselor, peer_supporter, admin",
        )

    email_normalized = payload.email.strip().lower()
    existing = (
        await db.execute(select(User).where(func.lower(User.email) == email_normalized).limit(1))
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this email already exists",
        )

    temp_password: Optional[str] = None
    if payload.password:
        password_hash = pkg._hash_password(payload.password)
    else:
        temp_password = pkg.secrets.token_urlsafe(12)
        password_hash = pkg._hash_password(temp_password)

    user = User(
        email=email_normalized,
        name=payload.name,
        role=requested_role,
        password_hash=password_hash,
        is_active=payload.is_active,
        email_verified=payload.email_verified,
        allow_email_checkins=payload.allow_email_checkins,
        created_at=datetime.utcnow(),
        last_login=None,
        check_in_code=pkg.uuid.uuid4().hex,
    )

    db.add(user)
    try:
        await db.commit()
        await db.refresh(user)
    except Exception as exc:
        await db.rollback()
        logger.exception("Failed to create user")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create user",
        ) from exc

    return AdminCreateUserResponse(
        user_id=user.id,
        email=user.email,
        role=user.role,
        temporary_password=temp_password,
    )


@router.put("/users/{user_id}/email-checkins")
async def update_user_email_checkins(
    user_id: int,
    enabled: bool = Query(..., alias="enabled"),
    allow_email_checkins: Optional[bool] = Query(None, alias="allow_email_checkins"),
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
):
    """Update the email check-in preference for a user."""
    logger.info("Admin %s updating email check-ins for user %s", admin_user.id, user_id)
    user = (
        await db.execute(
            select(User)
            .options(selectinload(User.preferences))
            .where(User.id == user_id)
        )
    ).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    resolved = enabled if allow_email_checkins is None else allow_email_checkins
    await ensure_user_normalized_tables(db, user)
    await set_checkins_opt_in(db, user=user, allow=bool(resolved))

    user.allow_email_checkins = bool(resolved)
    await db.commit()
    await db.refresh(user)
    return {"user_id": user_id, "allow_email_checkins": resolved}


@router.put("/users/{user_id}/status")
async def update_user_status(
    user_id: int,
    is_active: bool,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
):
    """Activate or deactivate a user account."""
    _ensure_admin_only(admin_user)
    logger.info("Admin %s updating status for user %s", admin_user.id, user_id)
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    if user.id == admin_user.id and not is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot deactivate your own account.",
        )

    user.is_active = is_active
    await db.commit()
    await db.refresh(user)
    return {"user_id": user_id, "is_active": is_active}


@router.put("/users/{user_id}/role")
async def update_user_role(
    user_id: int,
    role: str,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
):
    """Update a user's role."""
    _ensure_admin_only(admin_user)
    logger.info("Admin %s updating role for user %s", admin_user.id, user_id)
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    requested_role = _normalize_role(role)
    user.role = requested_role
    await db.commit()
    await db.refresh(user)
    return {"user_id": user_id, "role": requested_role}


@router.put("/users/{user_id}")
async def update_user(
    user_id: int,
    payload: AdminUpdateUserRequest,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
):
    """Update basic user fields used by the admin panel."""
    _ensure_admin_only(admin_user)

    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    needs_normalization = any(
        value is not None
        for value in (
            payload.phone,
            payload.allow_email_checkins,
            payload.date_of_birth,
        )
    )
    if needs_normalization:
        await ensure_user_normalized_tables(db, user)

    if payload.email is not None:
        email_normalized = payload.email.strip().lower()
        existing = (
            await db.execute(
                select(User)
                .where(func.lower(User.email) == email_normalized)
                .where(User.id != user_id)
                .limit(1)
            )
        ).scalar_one_or_none()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A different user with this email already exists",
            )
        user.email = email_normalized

    if payload.name is not None:
        user.name = payload.name
    if payload.phone is not None:
        if user.profile is None:
            user.profile = UserProfile(user_id=user.id, country="Indonesia")
            db.add(user.profile)
        user.profile.phone = payload.phone
        if hasattr(user, "phone"):
            user.phone = payload.phone
    if payload.wallet_address is not None:
        user.wallet_address = payload.wallet_address
    if payload.allow_email_checkins is not None:
        await set_checkins_opt_in(db, user=user, allow=bool(payload.allow_email_checkins))
        user.allow_email_checkins = bool(payload.allow_email_checkins)
    if payload.is_active is not None:
        user.is_active = payload.is_active
    if payload.date_of_birth is not None:
        if user.profile is None:
            user.profile = UserProfile(user_id=user.id, country="Indonesia")
            db.add(user.profile)
        user.profile.date_of_birth = payload.date_of_birth
        if hasattr(user, "date_of_birth"):
            user.date_of_birth = payload.date_of_birth

    if payload.role is not None:
        requested_role = _normalize_role(payload.role)
        if requested_role == "admin":
            _ensure_admin_only(admin_user)
        user.role = requested_role

    user.updated_at = datetime.utcnow()
    db.add(user)
    try:
        await db.commit()
        await db.refresh(user)
    except Exception as exc:
        await db.rollback()
        logger.exception("Failed to update user %s", user_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update user",
        ) from exc

    return {"message": "User updated", "user_id": user_id}


@router.delete("/users/{user_id}")
async def delete_user(
    user_id: int,
    permanent: bool = Query(False, description="Permanently delete (default: soft deactivate)"),
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
):
    """Delete or deactivate a user."""
    _ensure_admin_only(admin_user)
    logger.info("Admin %s deleting user %s (permanent=%s)", admin_user.id, user_id, permanent)
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    if not permanent:
        user.is_active = False
        await db.commit()
        await db.refresh(user)
        return {"message": f"User {user_id} deactivated", "user_id": user_id}

    await db.delete(user)
    await db.commit()
    return {"message": f"User {user_id} deleted", "user_id": user_id}


@router.post("/users/{user_id}/reset-password")
async def reset_user_password(
    user_id: int,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
):
    """Email a password-reset link to the user."""
    logger.info("Admin %s requesting password reset for user %s", admin_user.id, user_id)
    if getattr(admin_user, "role", None) != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admin users can reset passwords",
        )

    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    user_email = decrypt_user_email(user.email)
    if not user_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User does not have an email address",
        )

    from app.utils.password_reset import create_password_reset_token

    sent = await create_password_reset_token(db, user_email)
    if not sent:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to send the password reset email. Check SMTP configuration.",
        )

    logger.info("Password reset email sent for user %s (admin-initiated)", user_id)
    return {
        "message": "Password reset email sent to the user",
        "user_id": user_id,
        "email": user_email,
    }
