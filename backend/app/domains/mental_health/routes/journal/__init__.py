"""Journal routes package."""
from __future__ import annotations

from fastapi import APIRouter, Depends

from app.dependencies import get_current_active_user

from .analytics_export import (
    export_journal_entries,
    get_journal_analytics,
    router as analytics_export_router,
)
from .entries import (
    create_or_update_journal_entry,
    delete_journal_entry,
    get_all_journal_entries,
    get_all_user_tags,
    get_journal_entry_by_date,
    router as entries_router,
    search_journal_entries,
)
from .helpers import _normalize_tags, analyze_journal_entry_for_insights

router = APIRouter(
    prefix="/api/v1/journal",
    tags=["Journal"],
    dependencies=[Depends(get_current_active_user)],
)
router.include_router(entries_router)
router.include_router(analytics_export_router)

__all__ = [
    "router",
    "_normalize_tags",
    "analyze_journal_entry_for_insights",
    "create_or_update_journal_entry",
    "get_all_journal_entries",
    "get_journal_entry_by_date",
    "search_journal_entries",
    "get_journal_analytics",
    "export_journal_entries",
    "get_all_user_tags",
    "delete_journal_entry",
]
