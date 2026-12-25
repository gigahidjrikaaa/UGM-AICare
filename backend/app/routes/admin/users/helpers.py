"""Authentication and formatting helpers for admin user management."""
from __future__ import annotations

import datetime as dt
from typing import Any, Optional

from fastapi import HTTPException, status
from passlib.context import CryptContext

from app.core.role_utils import normalize_role as _normalize_role
from app.models import User

_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def _ensure_admin_only(admin_user: User) -> None:
    if _normalize_role(getattr(admin_user, "role", "")) != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )


def _hash_password(password: str) -> str:
    return _pwd_context.hash(password)


def _coerce_date(value: Any) -> Optional[dt.date]:
    if value is None:
        return None
    if isinstance(value, dt.date) and not isinstance(value, dt.datetime):
        return value
    try:
        if isinstance(value, str):
            return dt.date.fromisoformat(value)
        return dt.date.fromisoformat(str(value))
    except Exception:
        return None
