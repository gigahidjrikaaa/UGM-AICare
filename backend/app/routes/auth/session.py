"""Session inspection endpoints (/me and /debug-cookies)."""
from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth_utils import decrypt_and_validate_token
from app.core.auth import get_current_user as _get_current_user_core
from app.database import get_async_db
from app.models import User

from .helpers import serialize_user

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/me")
async def get_current_user_info(
    request: Request,
    db: AsyncSession = Depends(get_async_db),
) -> dict:
    """Return the currently authenticated user's public info (role, id, email, name)."""
    auth_header = request.headers.get("authorization")
    token: str | None = None
    if auth_header and isinstance(auth_header, str) and auth_header.lower().startswith("bearer "):
        parts = auth_header.split(" ", 1)
        if len(parts) == 2 and parts[1].strip():
            token = parts[1].strip()
    if not token:
        cookies = request.cookies or {}
        token = (
            cookies.get("access_token")
            or cookies.get("token")
            or cookies.get("auth")
            or cookies.get("next-auth.session-token")
        )
    if not token:
        logger.warning("/auth/me missing credentials (no header/cookies)")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing credentials")

    payload = decrypt_and_validate_token(token)
    if not payload.sub:
        logger.warning("/auth/me token missing subject claim")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject")

    try:
        user_id = int(payload.sub)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject")

    stmt = select(User).where(User.id == user_id)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    if not user:
        logger.warning("/auth/me user id %s not found", payload.sub)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    logger.debug("/auth/me success user_id=%s role=%s", user.id, user.role)
    return serialize_user(user)


@router.get("/debug-cookies", include_in_schema=False)
async def debug_cookies(
    request: Request,
    current_user: User = Depends(_get_current_user_core),
):
    from app.core.role_utils import normalize_role

    if normalize_role(current_user.role) != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required.",
        )

    interesting = [
        "access_token",
        "token",
        "auth",
        "next-auth.session-token",
        "__Secure-next-auth.session-token",
    ]
    found = {}
    for name in interesting:
        if name in request.cookies:
            val = request.cookies.get(name) or ""
            found[name] = val[:8] + ("..." if len(val) > 8 else "")
    return {"cookies": found, "count": len(found)}
