"""User management endpoints for the admin panel."""
from __future__ import annotations

import secrets
import uuid

from fastapi import APIRouter

from .helpers import _coerce_date, _ensure_admin_only, _hash_password, _pwd_context
from .mutations import (
    create_user,
    delete_user,
    reset_user_password,
    router as mutations_router,
    update_user,
    update_user_email_checkins,
    update_user_role,
    update_user_status,
)
from .queries import (
    get_user_detail,
    get_user_logs,
    get_users,
    list_agent_users,
    router as queries_router,
)

router = APIRouter(tags=["Admin - Users"])
router.include_router(queries_router)
router.include_router(mutations_router)

__all__ = [
    "router",
    "secrets",
    "uuid",
    "_pwd_context",
    "_ensure_admin_only",
    "_hash_password",
    "_coerce_date",
    "list_agent_users",
    "create_user",
    "get_users",
    "get_user_detail",
    "get_user_logs",
    "update_user_email_checkins",
    "update_user_status",
    "update_user_role",
    "update_user",
    "delete_user",
    "reset_user_password",
]
