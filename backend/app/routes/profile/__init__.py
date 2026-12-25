"""User profile routes package."""
from __future__ import annotations

from fastapi import APIRouter, Depends

from app.dependencies import get_current_active_user

from .helpers import (
    _build_avatar_url,
    _build_timeline,
    _calculate_age,
    _ensure_check_in_code,
    _normalize_optional_string,
)
from .overview import (
    get_profile_overview,
    refresh_user_stats,
    router as overview_router,
    update_profile_overview,
)
from .schemas import SimasterImportRequest, SimasterImportResponse
from .settings_and_memory import (
    delete_ai_memory_fact,
    get_my_earned_badges,
    list_ai_memory_facts,
    router as settings_router,
    sync_user_achievements,
    update_checkin_settings,
)
from .simaster_and_erasure import (
    erase_account,
    import_simaster_data,
    router as simaster_erasure_router,
)

router = APIRouter(
    prefix="/api/v1/profile",
    tags=["Profile"],
    dependencies=[Depends(get_current_active_user)],
)
router.include_router(overview_router)
router.include_router(settings_router)
router.include_router(simaster_erasure_router)

__all__ = [
    "router",
    "SimasterImportRequest",
    "SimasterImportResponse",
    "_normalize_optional_string",
    "_calculate_age",
    "_ensure_check_in_code",
    "_build_avatar_url",
    "_build_timeline",
    "get_profile_overview",
    "refresh_user_stats",
    "update_profile_overview",
    "update_checkin_settings",
    "list_ai_memory_facts",
    "delete_ai_memory_fact",
    "sync_user_achievements",
    "get_my_earned_badges",
    "import_simaster_data",
    "erase_account",
]
