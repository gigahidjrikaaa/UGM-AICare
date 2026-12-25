"""Appointments routes package."""
from __future__ import annotations

from fastapi import APIRouter

from .mutations import (
    cancel_appointment,
    create_appointment,
    router as mutations_router,
    update_appointment,
    update_appointment_notes,
)
from .public import (
    get_appointment_type,
    get_appointment_types,
    get_counselor,
    get_counselors,
    router as public_router,
)
from .queries import (
    get_appointment,
    get_my_appointment_stats,
    get_my_appointments,
    router as queries_router,
)

router = APIRouter(tags=["Appointments"])
router.include_router(public_router, prefix="/api/v1/appointments")
router.include_router(queries_router, prefix="/api/v1/appointments")
router.include_router(mutations_router, prefix="/api/v1/appointments")

__all__ = [
    "router",
    "get_counselors",
    "get_counselor",
    "get_appointment_types",
    "get_appointment_type",
    "create_appointment",
    "get_my_appointments",
    "get_my_appointment_stats",
    "get_appointment",
    "update_appointment",
    "update_appointment_notes",
    "cancel_appointment",
]
