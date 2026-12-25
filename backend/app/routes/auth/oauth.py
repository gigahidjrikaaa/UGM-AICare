"""Google OAuth token exchange endpoint."""
from __future__ import annotations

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

from .helpers import (
    _cookie_flags,
    build_token_payload,
    normalize_oauth_role,
    serialize_user,
)
from .schemas import OAuthTokenRequest, Token

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/oauth/token", response_model=Token)
async def exchange_oauth_token(
    payload: OAuthTokenRequest,
    response: Response,
    http_request: Request,
    db: AsyncSession = Depends(get_async_db),
) -> dict:
    """Upsert a user coming from Google sign-in and issue an internal token."""
    import app.routes.auth as _auth_pkg

    await enforce_ip_rate_limit(http_request, bucket="oauth:m", limit=10, window_seconds=60)
    if payload.provider.lower() != "google":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported OAuth provider",
        )

    if payload.id_token:
        from app.core.google_auth import verify_google_id_token

        claims = await verify_google_id_token(payload.id_token)
    elif _auth_pkg.settings.oauth_require_id_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="A verified Google id_token is required for sign-in.",
        )
    else:
        if not payload.provider_account_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Missing provider account id",
            )
        claims = {
            "sub": payload.provider_account_id,
            "email": payload.email,
            "email_verified": True,
            "name": payload.name,
            "picture": payload.picture,
        }

    provider_account_id = str(claims.get("sub") or "").strip()
    if not provider_account_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google token is missing the subject claim.",
        )
    encrypted_email = claims.get("email") or None
    is_verified_flow = payload.id_token is not None

    stmt = select(User).where(User.google_sub == provider_account_id)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if user is None and encrypted_email:
        stmt = select(User).where(User.email == encrypted_email)
        result = await db.execute(stmt)
        candidate = result.scalar_one_or_none()
        if candidate is not None:
            if candidate.google_sub and candidate.google_sub != provider_account_id:
                logger.warning(
                    "Rejected Google link for email-linked account %s: already bound to another google_sub.",
                    candidate.id,
                )
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="This email is already linked to a different Google account.",
                )
            if is_verified_flow and claims.get("email_verified"):
                candidate.google_sub = provider_account_id
                db.add(candidate)
                user = candidate

    try:
        if user is None:
            role = normalize_oauth_role(encrypted_email, payload.role)
            user = User(
                google_sub=provider_account_id,
                email=encrypted_email,
                name=claims.get("name") or payload.name,
                role=role,
                is_active=True,
                email_verified=True,
                created_at=datetime.utcnow(),
                check_in_code=uuid.uuid4().hex,
            )
            db.add(user)
            await db.flush()

            from app.models import UserProfile

            user_profile = UserProfile(
                user_id=user.id,
                profile_photo_url=claims.get("picture") or payload.picture,
            )
            db.add(user_profile)
        else:
            updated = False
            if is_verified_flow and encrypted_email and claims.get("email_verified") and user.email != encrypted_email:
                user.email = encrypted_email
                updated = True
            verified_name = claims.get("name") or payload.name
            if verified_name and user.name != verified_name:
                user.name = verified_name
                updated = True
            if not user.is_active:
                user.is_active = True
                updated = True
            if not user.email_verified:
                user.email_verified = True
                updated = True
            if updated:
                db.add(user)

            picture = claims.get("picture") or payload.picture
            if picture:
                from app.models import UserProfile

                profile_result = await db.execute(
                    select(UserProfile).where(UserProfile.user_id == user.id)
                )
                existing_profile = profile_result.scalar_one_or_none()
                if existing_profile is None:
                    db.add(UserProfile(user_id=user.id, profile_photo_url=picture))
                elif not existing_profile.profile_photo_url:
                    existing_profile.profile_photo_url = picture
                    db.add(existing_profile)

        user.last_login = datetime.utcnow()
        db.add(user)
        await db.commit()
        await db.refresh(user)
    except Exception as exc:
        await db.rollback()
        logger.exception("Failed to exchange OAuth token for %s", provider_account_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error during OAuth sign-in",
        ) from exc

    access_token = create_access_token(build_token_payload(user))

    body = {
        "access_token": access_token,
        "token_type": "bearer",
        "user": serialize_user(
            user,
            fallback_email=payload.email,
            fallback_name=payload.name,
        ),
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
