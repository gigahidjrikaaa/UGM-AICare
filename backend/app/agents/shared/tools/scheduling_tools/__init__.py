"""
Appointment Scheduling Tools (Decorator Pattern).

Conversational appointment scheduling capabilities for Aika, allowing students
to book, cancel, reschedule, and inspect appointments with counselors.
"""
from __future__ import annotations

from .appointment_mutations import (
    book_appointment,
    cancel_appointment,
    reschedule_appointment,
)
from .appointment_queries import get_user_appointments
from .counselor_availability import (
    get_available_counselors,
    suggest_appointment_times,
)
from .helpers import (
    _WEEKDAY_NAMES,
    _build_upcoming_slot_windows,
    _matches_preferred_language,
    _normalize_schedule_entries,
    _parse_time_value,
    _windows_conflict,
)

__all__ = [
    "_WEEKDAY_NAMES",
    "_parse_time_value",
    "_normalize_schedule_entries",
    "_build_upcoming_slot_windows",
    "_windows_conflict",
    "_matches_preferred_language",
    "get_available_counselors",
    "suggest_appointment_times",
    "book_appointment",
    "cancel_appointment",
    "reschedule_appointment",
    "get_user_appointments",
]
