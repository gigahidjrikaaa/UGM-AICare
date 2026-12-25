"""Admin Case Management: comprehensive case CRUD, notes, assignments, and workflows."""
from __future__ import annotations

from fastapi import APIRouter

from app.schemas.admin.cases import CaseListResponse
from app.services.event_bus import EventType, publish_event

from .detail_queries import (
    get_case_conversation,
    get_case_detail,
    router as detail_queries_router,
)
from .helpers import _calculate_sla_status, _get_case_or_404, _to_note_item
from .list_queries import (
    add_note,
    list_cases,
    list_notes,
    router as list_queries_router,
)
from .mutations import assign_case, router as mutations_router, update_case_status

router = APIRouter(prefix="/cases", tags=["Admin - Cases"])
router.get("", response_model=CaseListResponse)(list_cases)
router.include_router(list_queries_router)
router.include_router(detail_queries_router)
router.include_router(mutations_router)

__all__ = [
    "router",
    "EventType",
    "publish_event",
    "_calculate_sla_status",
    "_to_note_item",
    "_get_case_or_404",
    "list_cases",
    "list_notes",
    "add_note",
    "get_case_detail",
    "update_case_status",
    "assign_case",
    "get_case_conversation",
]
