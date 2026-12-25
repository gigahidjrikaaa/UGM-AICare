"""CMA appointment scheduling node and deterministic counselor/slot selection."""
from __future__ import annotations

import logging
import sys
from datetime import datetime, timedelta
from types import ModuleType

from langchain_core.runnables import RunnableConfig
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graph_state import CMAState
from app.core.langfuse_config import trace_agent
from app.domains.mental_health.models.appointments import Appointment, Counselor

logger = logging.getLogger(__name__)


def _pkg() -> ModuleType:
    """Resolve the ``cma_graph`` package dynamically for test monkeypatching."""
    return sys.modules[__package__]


@trace_agent("CMA_ScheduleAppointment")
async def schedule_appointment_node(state: CMAState, config: RunnableConfig) -> CMAState:
    """Node: Schedule appointment with counselor."""
    pkg = _pkg()
    db: AsyncSession = config["configurable"]["db"]
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "cma::schedule_appointment", "cma")

    try:
        if not state.get("cma_context", {}).get("schedule_appointment", False):
            logger.info("Scheduling not requested, skipping appointment node")
            if execution_id:
                pkg.execution_tracker.complete_node(execution_id, "cma::schedule_appointment")
            return state

        user_id = state.get("user_id")
        assigned_counsellor_id = state.get("cma_context", {}).get("assigned_counsellor_id")
        severity = state.get("sta_context", {}).get("severity", "high")
        preferred_time = state.get("cma_context", {}).get("preferred_time")
        scheduling_context = state.get("cma_context", {}).get("scheduling_context", {})

        if not user_id:
            raise ValueError("user_id required for scheduling")

        counselor_cls = pkg.Counselor
        counselor_id = state.get("cma_context", {}).get("counselor_id")

        if not counselor_id and assigned_counsellor_id:
            psych_result = await db.execute(
                select(counselor_cls).where(counselor_cls.user_id == assigned_counsellor_id)
            )
            counselor = psych_result.scalar_one_or_none()
            if counselor:
                counselor_id = counselor.id

        if not counselor_id:
            logger.info("No counselor assigned, selecting best available match")
            counselor_id = await pkg._select_optimal_counselor(
                db=db,
                severity=severity,
                preferences=scheduling_context or {},
            )

        if not counselor_id:
            raise ValueError("No available counselor found for appointment")

        psych_result = await db.execute(
            select(counselor_cls).where(counselor_cls.id == counselor_id)
        )
        counselor = psych_result.scalar_one_or_none()

        if not counselor or not counselor.is_available:
            raise ValueError(f"Counselor {counselor_id} not available")

        appointment_datetime = await pkg._find_optimal_appointment_time(
            db=db,
            counselor=counselor,
            preferred_time=preferred_time,
            severity=severity,
            scheduling_context=scheduling_context or {},
        )

        if not appointment_datetime:
            raise ValueError("No suitable appointment time found")

        appointment_type_id = 3 if severity == "critical" else 1

        new_appointment = pkg.Appointment(
            user_id=user_id,
            counselor_id=counselor_id,
            appointment_type_id=appointment_type_id,
            appointment_datetime=appointment_datetime,
            notes="Auto-scheduled by CMA. Case severity: {}. Case ID: {}".format(
                severity, (state.get("cma_context") or {}).get("case_id")
            ),
            status="scheduled",
        )

        db.add(new_appointment)
        await db.commit()
        await db.refresh(new_appointment)

        state.setdefault("cma_context", {})["appointment_id"] = new_appointment.id
        state.setdefault("cma_context", {})["appointment_datetime"] = appointment_datetime.isoformat()
        state.setdefault("cma_context", {})["appointment_confirmed"] = True
        state.setdefault("cma_context", {})["counselor_id"] = counselor_id
        execution_path = state.get("execution_path", [])
        execution_path.append("schedule_appointment")
        state["execution_path"] = execution_path

        if execution_id:
            pkg.execution_tracker.complete_node(execution_id, "cma::schedule_appointment")

        logger.info(
            f"CMA scheduled appointment {new_appointment.id} for user {user_id} "
            f"with counselor {counselor.name} at {appointment_datetime}"
        )

    except Exception as e:
        error_msg = f"Appointment scheduling failed: {str(e)}"
        errors = state.get("errors", [])
        errors.append(error_msg)
        state["errors"] = errors
        state.setdefault("cma_context", {})["appointment_confirmed"] = False
        logger.error(error_msg, exc_info=True)

        if execution_id:
            pkg.execution_tracker.fail_node(execution_id, "cma::schedule_appointment", str(e))

    return state


async def _select_optimal_counselor(
    db: AsyncSession,
    severity: str,
    preferences: dict,
) -> int | None:
    """Deterministically select the best available counselor."""
    result = await db.execute(
        select(Counselor).where(Counselor.is_available).order_by(Counselor.id)
    )
    counselors = result.scalars().all()

    if not counselors:
        return None
    if len(counselors) == 1:
        return counselors[0].id

    urgent = severity.lower() in {"high", "critical"}

    lang_pref = (
        preferences.get("language")
        or preferences.get("preferred_language")
        or preferences.get("languages")
    )
    if isinstance(lang_pref, list):
        lang_pref = [str(x).lower() for x in lang_pref if str(x).strip()]
    elif lang_pref:
        lang_pref = str(lang_pref).lower()
    else:
        lang_pref = []

    spec_pref = preferences.get("specialization") or preferences.get("concerns")
    if isinstance(spec_pref, list):
        spec_pref = [str(x).lower() for x in spec_pref if str(x).strip()]
    elif spec_pref:
        spec_pref = [str(spec_pref).lower()]
    else:
        spec_pref = []

    def _langs(counselor: Counselor) -> list[str]:
        raw = counselor.languages or []
        if isinstance(raw, str):
            raw = [raw]
        return [str(x).lower() for x in raw if str(x).strip()]

    def _score(counselor: Counselor) -> tuple[float, ...]:
        score = 0.0
        langs = _langs(counselor)

        if lang_pref and any(
            lp in langs or (langs and any(l in lp for l in langs))
            for lp in lang_pref
        ):
            score += 3.0

        spec = str(counselor.specialization or "").lower()
        if spec_pref and any(p in spec for p in spec_pref):
            score += 2.0

        if counselor.availability_schedule:
            score += 1.0

        exp = float(counselor.years_of_experience or 0)
        rating = float(counselor.rating or 0)
        exp_w = 1.5 if urgent else 0.5
        score += exp_w * min(exp, 25.0) / 25.0
        score += rating / 5.0

        return (-score, -rating, -exp, counselor.id)

    return min(counselors, key=_score).id


async def _find_optimal_appointment_time(
    db: AsyncSession,
    counselor: Counselor,
    preferred_time: str | None,
    severity: str,
    scheduling_context: dict,
) -> datetime | None:
    """Deterministically pick the earliest conflict-free appointment slot."""
    _ = counselor.availability_schedule or {}
    start_date = datetime.now()
    end_date = start_date + timedelta(days=14)

    if severity == "critical":
        end_date = start_date + timedelta(days=3)

    available_slots: list[datetime] = []
    current = start_date
    while current < end_date:
        for hour in range(9, 17):
            slot_time = current.replace(hour=hour, minute=0, second=0, microsecond=0)
            if slot_time > datetime.now():
                available_slots.append(slot_time)
        current += timedelta(days=1)

    if not available_slots:
        logger.warning("No slots available for counselor %s", counselor.id)
        return None

    conflicts_result = await db.execute(
        select(Appointment.appointment_datetime).where(
            Appointment.counselor_id == counselor.id,
            Appointment.appointment_datetime >= start_date,
            Appointment.appointment_datetime <= end_date,
            Appointment.status.in_(["scheduled", "confirmed"]),
        )
    )
    booked_times = {
        apt.replace(minute=0, second=0, microsecond=0)
        for apt in conflicts_result.scalars().all()
    }
    available_slots = [slot for slot in available_slots if slot not in booked_times]

    if not available_slots:
        logger.warning("All slots are booked for counselor %s", counselor.id)
        return None

    return available_slots[0]
