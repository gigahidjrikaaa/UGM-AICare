"""Appointment and therapist management endpoints for the admin panel."""
from __future__ import annotations

from fastapi import APIRouter

from .appointments import (
    delete_appointment,
    get_appointment,
    get_appointments,
    router as appointments_router,
    update_appointment,
)
from .helpers import _map_counselor, _map_user
from .therapists import (
    create_therapist_schedule,
    delete_therapist_schedule,
    get_counselors,
    get_therapist_schedule,
    router as therapists_router,
    update_therapist_schedule,
)

router = APIRouter(tags=["Admin - Appointments"])
router.include_router(therapists_router)
router.include_router(appointments_router)

__all__ = [
    "router",
    "_map_counselor",
    "_map_user",
    "get_counselors",
    "get_appointments",
    "get_appointment",
    "update_appointment",
    "delete_appointment",
    "get_therapist_schedule",
    "create_therapist_schedule",
    "update_therapist_schedule",
    "delete_therapist_schedule",
]
