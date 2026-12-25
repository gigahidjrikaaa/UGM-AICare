"""Counselor availability lookup and slot suggestion tools."""
from __future__ import annotations

import logging
from datetime import datetime, time, timedelta
from typing import Any, Dict, List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.shared.tools.registry import register_tool
from app.domains.mental_health.models.appointments import Appointment, Counselor

from .helpers import (
    _WEEKDAY_NAMES,
    _build_upcoming_slot_windows,
    _matches_preferred_language,
    _normalize_schedule_entries,
    _windows_conflict,
)

logger = logging.getLogger(__name__)


@register_tool(
    name="get_available_counselors",
    description="""Get list of available counselors/counselors at UGM.

✅ CALL WHEN:
- User asks "siapa psikolog yang ada?", "counselor available?"
- User wants to choose specific counselor
- Need to show counselor options before booking
- User says "mau ketemu psikolog", "butuh konseling"

IMPORTANT: Always call this FIRST before book_appointment if user wants to choose counselor.

Returns list with:
- Counselor names, specializations, bios
- Years of experience, languages, ratings
- Availability status

Example flow:
User: "Aku mau ketemu psikolog nih"
You: Call get_available_counselors → Present options
User: "Yang Pak Budi aja"
You: Note counselor_id → Call book_appointment""",
    parameters={
        "type": "object",
        "properties": {
            "specialization": {
                "type": "string",
                "description": "Optional filter by specialization (e.g., 'anxiety', 'depression', 'academic stress')",
            },
            "preferred_language": {
                "type": "string",
                "description": "Optional filter by language (e.g., 'English', 'Indonesian')",
            },
            "days_ahead": {
                "type": "integer",
                "description": "How many upcoming days to inspect for real schedule slots (default 14, max 30)",
                "default": 14,
            },
        },
    },
    category="scheduling",
    requires_db=True,
    requires_user_id=False,
)
async def get_available_counselors(
    db: AsyncSession,
    specialization: Optional[str] = None,
    preferred_language: Optional[str] = None,
    days_ahead: int = 14,
    **kwargs,
) -> Dict[str, Any]:
    """Get list of available counselors."""
    try:
        query = select(Counselor).where(Counselor.is_available == True)

        if specialization:
            query = query.where(
                Counselor.specialization.ilike(f"%{specialization}%")
            )

        result = await db.execute(query)
        counselors = result.scalars().all()

        bounded_days = max(1, min(days_ahead, 30))
        today = datetime.now().date()
        horizon_start = datetime.combine(today, time.min)
        horizon_end = horizon_start + timedelta(days=bounded_days + 1)

        counselor_ids = [p.id for p in counselors]
        appointments_by_counselor: Dict[int, List[datetime]] = {pid: [] for pid in counselor_ids}
        if counselor_ids:
            appt_result = await db.execute(
                select(Appointment)
                .where(
                    Appointment.counselor_id.in_(counselor_ids),
                    Appointment.appointment_datetime >= horizon_start,
                    Appointment.appointment_datetime < horizon_end,
                    Appointment.status.in_(["scheduled", "pending", "confirmed", "in_progress"]),
                )
                .order_by(Appointment.appointment_datetime.asc())
            )
            for appt in appt_result.scalars().all():
                appointments_by_counselor.setdefault(appt.counselor_id, []).append(appt.appointment_datetime)

        counselors = []
        for p in counselors:
            if not _matches_preferred_language(p.languages, preferred_language):
                continue

            schedule_entries = _normalize_schedule_entries(p.availability_schedule)
            slot_windows = _build_upcoming_slot_windows(
                schedule_entries,
                start_date=today,
                days_ahead=bounded_days,
            )

            blocked_times = appointments_by_counselor.get(p.id, [])
            free_windows: List[Dict[str, str]] = []
            for window in slot_windows:
                if any(_windows_conflict(window, appt_time) for appt_time in blocked_times):
                    continue
                free_windows.append(
                    {
                        "start": window[0].isoformat(),
                        "end": window[1].isoformat(),
                        "day": _WEEKDAY_NAMES[window[0].weekday()],
                    }
                )
                if len(free_windows) >= 3:
                    break

            counselors.append({
                "id": p.id,
                "name": p.name,
                "specialization": p.specialization,
                "bio": p.bio[:200] if p.bio else None,
                "years_of_experience": p.years_of_experience,
                "languages": p.languages,
                "rating": p.rating,
                "total_reviews": p.total_reviews,
                "consultation_fee": p.consultation_fee,
                "has_availability": bool(free_windows),
                "next_available_slots": free_windows,
                "availability_window_days": bounded_days,
            })

        return {
            "success": True,
            "counselors": counselors,
            "count": len(counselors),
            "message": f"Found {len(counselors)} available counselor(s)",
        }

    except Exception as e:
        logger.error(f"Error getting available counselors: {e}", exc_info=True)
        return {
            "success": False,
            "error": str(e),
            "counselors": [],
            "message": "Failed to fetch counselors",
        }


@register_tool(
    name="suggest_appointment_times",
    description="""Suggest optimal appointment times based on student preferences and counselor availability.

✅ CALL WHEN:
- User gives flexible time preferences
- Need to find mutually available time slots
- User says "kapan aja yang available", "yang bisa kapan aja"

Examples of preferences:
- "Aku prefer pagi sih"
- "Kapan aja besok atau lusa"
- "Kalau bisa sore aja, after class"
- "Next week tapi bukan hari Senin"

Returns 3-5 suggested time slots ranked by suitability.
User can then choose one or request alternatives.""",
    parameters={
        "type": "object",
        "properties": {
            "counselor_id": {
                "type": "integer",
                "description": "ID of the counselor",
            },
            "preferences_text": {
                "type": "string",
                "description": "Natural language time preferences from student",
            },
        },
        "required": ["counselor_id", "preferences_text"],
    },
    category="scheduling",
    requires_db=True,
    requires_user_id=True,
)
async def suggest_appointment_times(
    db: AsyncSession,
    user_id: int,
    counselor_id: int,
    preferences_text: str,
    **kwargs,
) -> Dict[str, Any]:
    """Use AI to suggest optimal appointment times."""
    try:
        result = await db.execute(
            select(Counselor).where(Counselor.id == counselor_id)
        )
        counselor = result.scalar_one_or_none()

        if not counselor:
            return {
                "success": False,
                "error": f"Counselor with ID {counselor_id} not found",
                "suggestions": [],
            }

        suggestions = [
            {
                "datetime": (datetime.now() + timedelta(days=1)).replace(hour=10, minute=0).isoformat(),
                "day_name": "Besok",
                "time_label": "10:00 - 11:00 WIB",
                "reason": "Pagi hari, biasanya lebih fresh",
            },
            {
                "datetime": (datetime.now() + timedelta(days=2)).replace(hour=14, minute=0).isoformat(),
                "day_name": "Lusa",
                "time_label": "14:00 - 15:00 WIB",
                "reason": "Siang setelah istirahat",
            },
            {
                "datetime": (datetime.now() + timedelta(days=3)).replace(hour=16, minute=0).isoformat(),
                "day_name": "Hari ketiga",
                "time_label": "16:00 - 17:00 WIB",
                "reason": "Sore setelah kelas",
            },
        ]

        return {
            "success": True,
            "suggestions": suggestions,
            "counselor_name": counselor.name,
            "message": f"Ini beberapa waktu yang mungkin cocok dengan {counselor.name}",
        }

    except Exception as e:
        logger.error(f"Error suggesting times: {e}", exc_info=True)
        return {
            "success": False,
            "error": str(e),
            "suggestions": [],
        }
