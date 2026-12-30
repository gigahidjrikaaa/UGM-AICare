"""User appointment query tools."""
from __future__ import annotations

import logging
from typing import Any, Dict

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.shared.tools.registry import register_tool
from app.domains.mental_health.models.appointments import Appointment, Counselor

logger = logging.getLogger(__name__)


@register_tool(
    name="get_user_appointments",
    description="""Get list of user's appointments (upcoming and past).

✅ CALL WHEN:
- User asks "jadwal saya kapan?", "cek appointment saya"
- User wants to see their history
- Before cancelling/rescheduling to get appointment IDs

Returns list of appointments with details.""",
    parameters={
        "type": "object",
        "properties": {
            "status": {
                "type": "string",
                "enum": ["scheduled", "completed", "cancelled", "all"],
                "description": "Filter by status (default: 'scheduled')",
            },
            "limit": {
                "type": "integer",
                "description": "Max number of appointments to return (default: 5)",
            },
        },
        "required": [],
    },
    category="scheduling",
    requires_db=True,
    requires_user_id=True,
)
async def get_user_appointments(
    db: AsyncSession,
    user_id: int,
    status: str = "scheduled",
    limit: int = 5,
    **kwargs,
) -> Dict[str, Any]:
    """Get user appointments."""
    try:
        query = select(Appointment).where(Appointment.user_id == user_id)

        if status != "all":
            query = query.where(Appointment.status == status)

        if status == "scheduled":
            query = query.order_by(Appointment.appointment_datetime.asc())
        else:
            query = query.order_by(Appointment.appointment_datetime.desc())

        query = query.limit(limit)

        result = await db.execute(query)
        appointments = result.scalars().all()

        counselor_ids = list(
            {appt.counselor_id for appt in appointments if appt.counselor_id is not None}
        )
        counselors_by_id: dict[int, Counselor] = {}
        if counselor_ids:
            psych_result = await db.execute(
                select(Counselor).where(Counselor.id.in_(counselor_ids))
            )
            counselors_by_id = {c.id: c for c in psych_result.scalars().all()}

        appt_list = []
        for appt in appointments:
            psych = (
                counselors_by_id.get(appt.counselor_id)
                if appt.counselor_id is not None
                else None
            )

            appt_list.append({
                "id": appt.id,
                "datetime": appt.appointment_datetime.isoformat(),
                "status": appt.status,
                "counselor_name": psych.name if psych else "Unknown",
                "notes": appt.notes,
            })

        return {
            "success": True,
            "appointments": appt_list,
            "count": len(appt_list),
            "message": f"Found {len(appt_list)} {status} appointment(s)",
        }

    except Exception as e:
        logger.error(f"Error getting user appointments: {e}", exc_info=True)
        return {
            "success": False,
            "error": str(e),
            "appointments": [],
        }
