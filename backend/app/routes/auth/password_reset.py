"""Password reset request, token validation, and reset endpoints."""
from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.ip_rate_limiter import enforce_ip_rate_limit
from app.database import get_async_db
from app.models.user import User

from .schemas import ForgotPasswordRequest, ForgotPasswordResponse

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/forgot-password", response_model=ForgotPasswordResponse)
async def forgot_password(
    request: ForgotPasswordRequest,
    http_request: Request,
    db: AsyncSession = Depends(get_async_db),
) -> ForgotPasswordResponse:
    """Initiate password reset process."""
    await enforce_ip_rate_limit(http_request, bucket="forgot:m", limit=3, window_seconds=60)
    await enforce_ip_rate_limit(http_request, bucket="forgot:h", limit=10, window_seconds=3600)
    try:
        logger.info("Password reset requested.")
        from app.utils.password_reset import create_password_reset_token

        await create_password_reset_token(db, request.email)
        return ForgotPasswordResponse(
            message="If an account with this email exists, a password reset link has been sent."
        )
    except Exception as exc:
        logger.error("Password reset error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error during password reset",
        ) from exc


@router.post("/validate-reset-token")
async def validate_reset_token(
    request: dict,
    db: AsyncSession = Depends(get_async_db),
) -> dict:
    """Validate a password reset token."""
    try:
        token = request.get("token")
        if not token or not isinstance(token, str):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Valid token is required",
            )

        from app.utils.password_reset import is_token_expired

        result = await db.execute(select(User).where(User.password_reset_token == token))
        user = result.scalar_one_or_none()

        if not user:
            return {"valid": False, "message": "Invalid reset token"}

        if is_token_expired(user.password_reset_expires):
            return {"valid": False, "message": "Reset token has expired"}

        return {"valid": True, "message": "Token is valid", "email": user.email}
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Token validation error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error during token validation",
        ) from exc


@router.post("/reset-password")
async def reset_password(
    request: dict,
    db: AsyncSession = Depends(get_async_db),
) -> dict:
    """Reset password using a valid reset token."""
    try:
        token = request.get("token")
        new_password = request.get("new_password")
        confirm_password = request.get("confirm_password")

        if not all([token, new_password, confirm_password]):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Token, new password, and confirmation password are required",
            )

        if (
            not isinstance(token, str)
            or not isinstance(new_password, str)
            or not isinstance(confirm_password, str)
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid data types provided",
            )

        if new_password != confirm_password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password confirmation does not match",
            )

        if len(new_password) < 8:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password must be at least 8 characters long",
            )

        from app.utils.password_reset import reset_password_with_token

        result = await reset_password_with_token(db, token, new_password)
        if not result["success"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=result["message"],
            )

        return result
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Password reset error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error during password reset",
        ) from exc
