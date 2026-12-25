"""Admin counselor management routes package."""
from __future__ import annotations

from fastapi import APIRouter

from app.schemas.counselor import CounselorListResponse, CounselorResponse

from .helpers import (
    _ensure_counselor_profiles,
    _prepare_counselor_display,
    require_admin,
)
from .mutations import (
    create_counselor,
    delete_counselor,
    router as mutations_router,
    toggle_availability,
    update_counselor,
)
from .queries import (
    get_counselor,
    get_counselor_stats,
    list_counselors,
    router as queries_router,
)

router = APIRouter(prefix="/admin/counselors", tags=["Admin - Counselors"])
router.get("", response_model=CounselorListResponse)(list_counselors)
router.include_router(queries_router)
router.post("", response_model=CounselorResponse, status_code=201)(create_counselor)
router.include_router(mutations_router)

__all__ = [
    "router",
    "require_admin",
    "_prepare_counselor_display",
    "_ensure_counselor_profiles",
    "list_counselors",
    "get_counselor",
    "get_counselor_stats",
    "create_counselor",
    "update_counselor",
    "toggle_availability",
    "delete_counselor",
]
