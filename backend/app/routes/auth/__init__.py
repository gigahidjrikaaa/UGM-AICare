"""Authentication routes package."""
from __future__ import annotations

from fastapi import APIRouter

from app.core.settings import settings

from .credentials import login_for_access_token, register_user, router as credentials_router
from .helpers import (
    _bool_env,
    _cookie_flags,
    build_token_payload,
    get_password_hash,
    normalize_oauth_role,
    pwd_context,
    serialize_user,
    verify_password,
)
from .oauth import exchange_oauth_token, router as oauth_router
from .password_reset import (
    forgot_password,
    reset_password,
    router as password_reset_router,
    validate_reset_token,
)
from .schemas import (
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    OAuthTokenRequest,
    RegisterRequest,
    RegisterResponse,
    Token,
    UserLoginRequest,
)
from .session import debug_cookies, get_current_user_info, router as session_router

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])
router.include_router(oauth_router)
router.include_router(credentials_router)
router.include_router(password_reset_router)
router.include_router(session_router)

__all__ = [
    "router",
    "settings",
    "pwd_context",
    "Token",
    "UserLoginRequest",
    "RegisterRequest",
    "RegisterResponse",
    "ForgotPasswordRequest",
    "OAuthTokenRequest",
    "ForgotPasswordResponse",
    "normalize_oauth_role",
    "serialize_user",
    "build_token_payload",
    "_bool_env",
    "_cookie_flags",
    "verify_password",
    "get_password_hash",
    "exchange_oauth_token",
    "login_for_access_token",
    "register_user",
    "forgot_password",
    "validate_reset_token",
    "reset_password",
    "get_current_user_info",
    "debug_cookies",
]
