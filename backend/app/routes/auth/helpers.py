"""Shared helpers for password hashing, JWT payload construction, and cookies."""
from __future__ import annotations

import logging
import os
from typing import Optional

from passlib.context import CryptContext  # type: ignore

from app.models import User
from app.services.user_normalization import (
    allow_email_checkins as allow_email_checkins_for_user,
)

logger = logging.getLogger(__name__)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def normalize_oauth_role(email: Optional[str], requested_role: Optional[str]) -> str:
    """Restrict accepted roles for OAuth sign-ins."""
    if requested_role in {"user", "guest"}:
        return requested_role
    if email and email.lower().endswith("@ugm.ac.id"):
        return "user"
    return "guest"


def serialize_user(
    user: User,
    *,
    fallback_email: Optional[str] = None,
    fallback_name: Optional[str] = None,
) -> dict:
    """Return a safe representation of the user for API responses."""
    profile_photo_url: Optional[str] = None
    if hasattr(user, "profile") and user.profile is not None:
        profile_photo_url = user.profile.profile_photo_url
    return {
        "id": str(user.id),
        "email": user.email or fallback_email,
        "name": user.name or fallback_name,
        "role": user.role,
        "google_sub": user.google_sub,
        "allow_email_checkins": bool(allow_email_checkins_for_user(user)),
        "profile_photo_url": profile_photo_url,
    }


def build_token_payload(user: User) -> dict[str, str]:
    payload: dict[str, str] = {
        "sub": str(user.id),
        "role": user.role,
        # Revocation epoch: dependencies.py rejects tokens whose tv lags the
        # user's current token_version (bumped on password reset).
        "tv": str(int(getattr(user, "token_version", 0) or 0)),
    }
    if user.google_sub:
        payload["google_sub"] = user.google_sub
    return payload


def _bool_env(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "y", "on"}


def _cookie_flags() -> tuple[bool, str]:
    """Cookie flags tuned by env vars (production-safe defaults)."""
    secure = _bool_env("COOKIE_SECURE", True)
    samesite = (os.getenv("COOKIE_SAMESITE") or ("none" if secure else "lax")).strip().lower()
    if samesite not in {"lax", "strict", "none"}:
        samesite = "none" if secure else "lax"

    if samesite == "none" and not secure:
        logger.warning("COOKIE_SAMESITE=none requires COOKIE_SECURE=true; falling back to samesite=lax")
        samesite = "lax"

    return secure, samesite


def verify_password(plain_password: str, hashed_password: Optional[str]) -> bool:
    return bool(hashed_password and pwd_context.verify(plain_password, hashed_password))


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)
