"""Email/password login and registration endpoints."""
from __future__ import annotations

import asyncio
import logging
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth_utils import create_access_token
from app.core.ip_rate_limiter import enforce_ip_rate_limit
from app.database import get_async_db
from app.models import User
from app.services.user_service import async_get_user_by_plain_email

from .helpers import (
    _cookie_flags,
    build_token_payload,
    get_password_hash,
    serialize_user,
    verify_password,
)
from .schemas import RegisterRequest, RegisterResponse, Token, UserLoginRequest

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/token", response_model=Token)
async def login_for_access_token(
    request: UserLoginRequest,
    response: Response,
    http_request: Request,
    db: AsyncSession = Depends(get_async_db),
) -> dict:
    await enforce_ip_rate_limit(http_request, bucket="login:m", limit=10, window_seconds=60)
    await enforce_ip_rate_limit(http_request, bucket="login:h", limit=50, window_seconds=3600)
    _email_domain = (
        request.email.split("@")[-1].lower()
        if request.email and "@" in request.email
        else "unknown"
    )
    logger.info("Login attempt (email domain: %s)", _email_domain)

    stmt = select(User).where(User.email == request.email)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        user = await async_get_user_by_plain_email(db, request.email)

    if (
        not user
        or not user.password_hash
        or not verify_password(request.password, user.password_hash)
    ):
        logger.warning("Authentication failed for: %s", request.email)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        logger.warning("Inactive account attempted login: %s", request.email)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated",
        )

    user.last_login = datetime.utcnow()
    db.add(user)

    max_retries = 3
    retry_delay = 0.5
    for attempt in range(max_retries):
        try:
            await db.commit()
            await db.refresh(user)
            break
        except Exception as exc:
            await db.rollback()
            exc_str = str(exc).lower()
            is_retryable = any(["connection" in exc_str, "timeout" in exc_str, "closed" in exc_str])
            if attempt < max_retries - 1 and is_retryable:
                logger.warning(
                    "Login commit failed (attempt %d/%d) for %s: %s. Retrying...",
                    attempt + 1,
                    max_retries,
                    request.email,
                    exc,
                )
                await asyncio.sleep(retry_delay)
                retry_delay *= 2
            else:
                logger.exception("Failed to finalize login for %s", request.email)
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Internal server error during login",
                ) from exc

    access_token = create_access_token(build_token_payload(user))

    logger.info("Login successful for user_id: %s, email: %s, role: %s", user.id, request.email, user.role)
    body = {
        "access_token": access_token,
        "token_type": "bearer",
        "user": serialize_user(user, fallback_email=request.email),
    }
    cookie_secure, cookie_samesite = _cookie_flags()
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=cookie_secure,
        samesite=cookie_samesite,
        max_age=60 * 60 * 24,
        path="/",
    )
    return body


@router.post("/register", response_model=RegisterResponse)
async def register_user(
    request: RegisterRequest,
    http_request: Request,
    db: AsyncSession = Depends(get_async_db),
) -> dict:
    await enforce_ip_rate_limit(http_request, bucket="register:m", limit=5, window_seconds=60)
    await enforce_ip_rate_limit(http_request, bucket="register:h", limit=20, window_seconds=3600)
    try:
        logger.info("User registration attempt for: %s", request.email)

        stmt = select(User).where(User.email == request.email)
        result = await db.execute(stmt)
        existing_user = result.scalar_one_or_none()

        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )

        hashed_password = get_password_hash(request.password)

        date_of_birth = None
        if request.dateOfBirth:
            try:
                date_of_birth = datetime.strptime(request.dateOfBirth, "%Y-%m-%d").date()
            except ValueError as exc:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid date format for dateOfBirth. Please use YYYY-MM-DD.",
                ) from exc

        new_user = User(
            name=request.name,
            email=request.email,
            password_hash=hashed_password,
            role="user",
            first_name=request.firstName,
            last_name=request.lastName,
            phone=request.phone,
            date_of_birth=date_of_birth,
            gender=request.gender,
            city=request.city,
            university=request.university,
            major=request.major,
            year_of_study=request.yearOfStudy,
            allow_email_checkins=request.allowEmailCheckins,
            check_in_code=uuid.uuid4().hex,
        )

        db.add(new_user)
        await db.flush()

        from app.models import UserConsentLedger, UserPreferences, UserProfile

        db.add(
            UserProfile(
                user_id=new_user.id,
                first_name=request.firstName,
                last_name=request.lastName,
                phone=request.phone,
                date_of_birth=date_of_birth,
                gender=request.gender,
                city=request.city,
                country="Indonesia",
                university=request.university,
                major=request.major,
                year_of_study=(
                    int(request.yearOfStudy)
                    if request.yearOfStudy and request.yearOfStudy.isdigit()
                    else None
                ),
            )
        )

        db.add(
            UserPreferences(
                user_id=new_user.id,
                preferred_language="id",
                preferred_timezone="Asia/Jakarta",
                allow_email_checkins=(
                    request.allowEmailCheckins
                    if request.allowEmailCheckins is not None
                    else True
                ),
                theme="system",
                aika_personality="empathetic",
                aika_response_length="balanced",
            )
        )

        db.add(
            UserConsentLedger(
                user_id=new_user.id,
                consent_type="data_sharing",
                granted=False,
                consent_version="v1.0",
                consent_language="id",
                consent_method="registration",
                timestamp=datetime.now(),
            )
        )
        db.add(
            UserConsentLedger(
                user_id=new_user.id,
                consent_type="research",
                granted=False,
                consent_version="v1.0",
                consent_language="id",
                consent_method="registration",
                timestamp=datetime.now(),
            )
        )

        await db.commit()
        await db.refresh(new_user)

        logger.info("User registered successfully: user_id=%s", new_user.id)
        return {
            "message": "User registered successfully",
            "user_id": new_user.id,
        }
    except HTTPException:
        raise
    except Exception as exc:
        await db.rollback()
        logger.error("User registration error: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error during user registration",
        ) from exc
