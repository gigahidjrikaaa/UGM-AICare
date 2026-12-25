"""Appointment booking, cancellation, and rescheduling tools."""
from __future__ import annotations

import logging
from datetime import datetime
from typing import Any, Dict, Optional

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.shared.tools.registry import register_tool
from app.domains.mental_health.models.appointments import (
    Appointment,
    AppointmentType,
    Counselor,
)

logger = logging.getLogger(__name__)


@register_tool(
    name="book_appointment",
    description="""Book a counseling appointment with a counselor at UGM.

✅ CALL WHEN USER:
- Explicitly requests appointment: "mau booking", "jadwalin konseling"
- Confirms specific time: "oke jam 2 aja", "besok sore"
- Says "mau ketemu psikolog"

❌ DO NOT CALL:
- When just gathering preferences (ask first, then book)
- For general questions about counseling

IMPORTANT FLOW:
1. User expresses intent → call get_available_counselors first
2. User chooses counselor → ask for preferred time
3. User confirms time → call book_appointment

Returns appointment confirmation with:
- Appointment ID, date/time, location
- Counselor info
- How to cancel/reschedule""",
    parameters={
        "type": "object",
        "properties": {
            "counselor_id": {
                "type": "integer",
                "description": "ID of counselor (from get_available_counselors). Optional if auto-assign.",
            },
            "appointment_datetime": {
                "type": "string",
                "description": "ISO 8601 datetime (YYYY-MM-DDTHH:MM:SS). Example: '2025-11-19T14:00:00'",
            },
            "appointment_type_id": {
                "type": "integer",
                "description": "1=General Counseling, 2=Academic, 3=Career, 4=Crisis. Default 1.",
            },
            "notes": {
                "type": "string",
                "description": "Optional notes about appointment reason",
            },
        },
        "required": ["appointment_datetime"],
    },
    category="scheduling",
    requires_db=True,
    requires_user_id=True,
)
async def book_appointment(
    db: AsyncSession,
    user_id: int,
    appointment_datetime: str,
    counselor_id: Optional[int] = None,
    appointment_type_id: int = 1,
    notes: str = "",
    **kwargs,
) -> Dict[str, Any]:
    """Book counseling appointment."""
    try:
        appt_dt = datetime.fromisoformat(appointment_datetime.replace("Z", "+00:00"))

        if not counselor_id:
            result = await db.execute(
                select(Counselor)
                .where(Counselor.is_available == True)
                .limit(1)
            )
            counselor = result.scalar_one_or_none()
            if not counselor:
                return {
                    "success": False,
                    "error": "No available counselors found",
                }
            counselor_id = counselor.id
        else:
            result = await db.execute(
                select(Counselor).where(Counselor.id == counselor_id)
            )
            counselor = result.scalar_one_or_none()
            if not counselor:
                return {
                    "success": False,
                    "error": f"Counselor ID {counselor_id} not found",
                }

        appointment = Appointment(
            user_id=user_id,
            counselor_id=counselor_id,
            appointment_datetime=appt_dt,
            appointment_type_id=appointment_type_id,
            status="scheduled",
            notes=notes,
        )

        db.add(appointment)
        await db.commit()
        await db.refresh(appointment)

        type_result = await db.execute(
            select(AppointmentType).where(AppointmentType.id == appointment_type_id)
        )
        appt_type = type_result.scalar_one_or_none()

        return {
            "success": True,
            "appointment": {
                "id": appointment.id,
                "student_id": appointment.user_id,
                "counselor_id": appointment.counselor_id,
                "appointment_datetime": appointment.appointment_datetime.isoformat(),
                "status": appointment.status,
                "notes": appointment.notes,
                "counselor": {
                    "id": counselor.id,
                    "name": counselor.name,
                    "specialization": counselor.specialization,
                },
                "appointment_type": {
                    "id": appt_type.id if appt_type else None,
                    "name": appt_type.name if appt_type else "General Counseling",
                    "duration_minutes": appt_type.duration_minutes if appt_type else 60,
                },
            },
            "message": f"Appointment successfully booked with {counselor.name}",
        }

    except Exception as e:
        logger.error(f"Error booking appointment: {e}", exc_info=True)
        await db.rollback()
        return {
            "success": False,
            "error": str(e),
            "message": "Failed to book appointment",
        }


@register_tool(
    name="cancel_appointment",
    description="""Cancel an existing appointment.

✅ CALL WHEN:
- User says "mau cancel appointment", "batalin janji"
- User wants to cancel their scheduled session

Returns confirmation of cancellation.
Appointment status changed to 'cancelled' in database.""",
    parameters={
        "type": "object",
        "properties": {
            "appointment_id": {
                "type": "integer",
                "description": "ID of appointment to cancel",
            },
            "reason": {
                "type": "string",
                "description": "Reason for cancellation",
            },
        },
        "required": ["appointment_id"],
    },
    category="scheduling",
    requires_db=True,
    requires_user_id=True,
)
async def cancel_appointment(
    db: AsyncSession,
    user_id: int,
    appointment_id: int,
    reason: str = "No reason provided",
    **kwargs,
) -> Dict[str, Any]:
    """Cancel appointment."""
    try:
        result = await db.execute(
            select(Appointment)
            .where(
                and_(
                    Appointment.id == appointment_id,
                    Appointment.user_id == user_id,
                )
            )
        )
        appointment = result.scalar_one_or_none()

        if not appointment:
            return {
                "success": False,
                "error": f"Appointment ID {appointment_id} not found or not owned by user",
            }

        if appointment.status == "cancelled":
            return {
                "success": False,
                "error": "Appointment is already cancelled",
            }

        appointment.status = "cancelled"
        appointment.notes = f"{appointment.notes}\n\nCancellation reason: {reason}"
        await db.commit()

        return {
            "success": True,
            "appointment_id": appointment_id,
            "message": f"Appointment #{appointment_id} successfully cancelled",
        }

    except Exception as e:
        logger.error(f"Error cancelling appointment: {e}", exc_info=True)
        await db.rollback()
        return {
            "success": False,
            "error": str(e),
            "message": "Failed to cancel appointment",
        }


@register_tool(
    name="reschedule_appointment",
    description="""Reschedule an existing appointment to a new time.

✅ CALL WHEN:
- User says "mau reschedule", "ganti waktu appointment"
- User wants to change their scheduled time

Returns confirmation with new appointment details.""",
    parameters={
        "type": "object",
        "properties": {
            "appointment_id": {
                "type": "integer",
                "description": "ID of appointment to reschedule",
            },
            "new_datetime": {
                "type": "string",
                "description": "New datetime in ISO format (YYYY-MM-DDTHH:MM:SS)",
            },
            "reason": {
                "type": "string",
                "description": "Optional reason for rescheduling",
            },
        },
        "required": ["appointment_id", "new_datetime"],
    },
    category="scheduling",
    requires_db=True,
    requires_user_id=True,
)
async def reschedule_appointment(
    db: AsyncSession,
    user_id: int,
    appointment_id: int,
    new_datetime: str,
    reason: str = "Rescheduled by student",
    **kwargs,
) -> Dict[str, Any]:
    """Reschedule appointment."""
    try:
        result = await db.execute(
            select(Appointment)
            .where(
                and_(
                    Appointment.id == appointment_id,
                    Appointment.user_id == user_id,
                )
            )
        )
        appointment = result.scalar_one_or_none()

        if not appointment:
            return {
                "success": False,
                "error": f"Appointment ID {appointment_id} not found or not owned by user",
            }

        if appointment.status == "cancelled":
            return {
                "success": False,
                "error": "Cannot reschedule a cancelled appointment",
            }

        new_dt = datetime.fromisoformat(new_datetime.replace("Z", "+00:00"))
        old_dt = appointment.appointment_datetime

        appointment.appointment_datetime = new_dt
        appointment.notes = (
            f"{appointment.notes}\n\nRescheduled from {old_dt.isoformat()} "
            f"to {new_dt.isoformat()}. Reason: {reason}"
        )
        await db.commit()
        await db.refresh(appointment)

        return {
            "success": True,
            "appointment": {
                "id": appointment.id,
                "old_datetime": old_dt.isoformat(),
                "new_datetime": appointment.appointment_datetime.isoformat(),
                "status": appointment.status,
            },
            "message": f"Appointment #{appointment_id} successfully rescheduled",
        }

    except Exception as e:
        logger.error(f"Error rescheduling appointment: {e}", exc_info=True)
        await db.rollback()
        return {
            "success": False,
            "error": str(e),
            "message": "Failed to reschedule appointment",
        }
