"""Proactive trigger pack: no-activity nudge, screening follow-up, quests-ready.

Three consent-gated triggers extending the proactive pipeline:

1. ``no_activity_nudge`` — daily scan (``run_proactive_trigger_scan``); students
   inactive for 7-30 days get a gentle in-app re-engagement nudge. Delivered
   directly (batch-insert style, like the weekly self-report prompt).
2. ``screening_followup`` — durable AutopilotAction enqueued when a moderate+
   formal screening is submitted (crisis flags escalate through the human path
   instead); the autopilot worker delivers it ~3 days later. Two-phase pattern
   like ``plan_followup``: :func:`schedule_screening_followup` enqueues,
   :func:`deliver_screening_followup` delivers from the worker.
3. ``quests_ready`` — daily scan; recent quest players get a "today's quests
   are ready" ping so the quest board stops being pull-only.

Every path gates on ``User.is_active`` + ``consent_proactive_chat``, the
source-agnostic 48h proactive cap, per-trigger cooldowns, and the
``PROACTIVE_TRIGGERS_ENABLED`` kill-switch. Copy is Indonesian; the nudge
carries crisis numbers. Frontend needs nothing special: the generic
``proactive_message`` SSE event routes through the existing badge/chat flow.
"""
from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from uuid import uuid4
from typing import Any, Dict, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.settings import settings
from app.domains.mental_health.models.quests import QuestInstance
from app.domains.mental_health.models import Conversation, FormalScreeningSubmission
from app.domains.mental_health.models.autopilot_actions import AutopilotAction
from app.models import User
from app.models.proactive_message import (
    ProactiveMessage,
    ProactiveMessageSource,
    ProactiveMessageStatus,
)

logger = logging.getLogger(__name__)

# ---- Trigger tuning ----------------------------------------------------
#: Student must have been quiet at least this long before a nudge.
NUDGE_INACTIVITY_DAYS_MIN = 7
#: ...but students gone longer than this are not nudged (avoid poking churn).
NUDGE_INACTIVITY_DAYS_MAX = 30
NUDGE_COOLDOWN_DAYS = 7
QUESTS_READY_COOLDOWN_DAYS = 3
#: Quest engagement window: any QuestInstance issued in the last 14 days
#: marks a student as quest-active and eligible for the daily ping.
QUESTS_ACTIVE_WINDOW_DAYS = 14
#: Screening follow-up lands this many days after the submission.
FOLLOWUP_DELAY_DAYS = 3
FOLLOWUP_COOLDOWN_DAYS = 7
#: Source-agnostic anti-spam: no proactive message of any kind within this
#: window (same cap the plan follow-up and trajectory check-in enforce).
GLOBAL_CAP_HOURS = 48

# ---- Copy (Indonesian) -------------------------------------------------
NO_ACTIVITY_NUDGE_TEXT = (
    "Hei, lama nggak ketemu 🌿\n\n"
    "Sudah beberapa hari sejak terakhir kali kita ngobrol. Tidak apa-apa — "
    "hidup mahasiswa sibuk. Kalau mau cerita apa pun (atau cuma mau bilang "
    "hi), aku di sini.\n\n"
    "Kalau sedang darurat: SEJIWA 119 tekan 8 (gratis, 24 jam) atau Crisis "
    "Centre UGM 0851-0111-0800."
)

QUESTS_READY_TEXT = (
    "Misi harian hari ini sudah tersedia 🎮\n\n"
    "Selesaikan sebelum tengah malam biar streak kamu tetap jalan. "
    "Buka menu Quest untuk mulai."
)

SCREENING_FOLLOWUP_TEXT = (
    "Beberapa hari lalu kamu mengisi {instrument} 🌿\n\n"
    "Gimana perasaanmu sejak itu? Kalau mau, kita bisa ngobrol di sini — "
    "atau kamu bisa mengisi ulang instrumen di menu Wawasan untuk melihat "
    "perkembanganmu.\n\n"
    "Kalau ada yang terasa berat, konselor kampus siap membantu: buka menu "
    "Appointment untuk menjadwalkan sesi."
)


# ---- Shared cap / cooldown helpers -------------------------------------


async def _has_recent_proactive(
    db: AsyncSession, user_id: int, *, hours: int = GLOBAL_CAP_HOURS
) -> bool:
    """Source-agnostic 48h cap: any pending/read proactive message recently?"""
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    result = await db.execute(
        select(ProactiveMessage.id)
        .where(
            ProactiveMessage.user_id == user_id,
            ProactiveMessage.created_at >= cutoff,
            ProactiveMessage.status.in_(
                [ProactiveMessageStatus.pending, ProactiveMessageStatus.read]
            ),
        )
        .limit(1)
    )
    return result.scalar_one_or_none() is not None


async def _has_recent_source(
    db: AsyncSession, user_id: int, source: ProactiveMessageSource, *, days: int
) -> bool:
    """Per-trigger cooldown: this source already delivered within ``days``?"""
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(ProactiveMessage.id)
        .where(
            ProactiveMessage.user_id == user_id,
            ProactiveMessage.source == source,
            ProactiveMessage.created_at >= cutoff,
        )
        .limit(1)
    )
    return result.scalar_one_or_none() is not None


# ---- Pure predicates ----------------------------------------------------


def should_send_no_activity_nudge(
    *,
    last_activity: Optional[datetime],
    now: datetime,
    recent_nudge: bool,
    recent_proactive: bool,
    min_days: int = NUDGE_INACTIVITY_DAYS_MIN,
    max_days: int = NUDGE_INACTIVITY_DAYS_MAX,
) -> bool:
    """True when the student has been quiet between ``min_days`` and
    ``max_days`` and neither cooldown nor the global cap applies."""
    if last_activity is None or recent_nudge or recent_proactive:
        return False
    days_quiet = (now - last_activity).days
    return min_days <= days_quiet <= max_days


def should_send_quests_ready(
    *, quest_engaged: bool, recent_ping: bool, recent_proactive: bool
) -> bool:
    return quest_engaged and not recent_ping and not recent_proactive


# ---- Delivery -----------------------------------------------------------


async def _deliver(
    db: AsyncSession,
    *,
    user: User,
    source: ProactiveMessageSource,
    content: str,
    session_id: str,
    source_entity_id: Optional[int] = None,
    commit: bool = False,
) -> ProactiveMessage:
    """Insert a pending ProactiveMessage and broadcast the SSE event.

    SSE failure is logged and swallowed — delivery must never fail because
    the socket layer is down (the REST poll still returns the row).
    """
    now = datetime.now(timezone.utc)
    message = ProactiveMessage(
        id=str(uuid4()),
        user_id=user.id,
        source=source,
        source_entity_id=source_entity_id,
        session_id=session_id,
        content_redacted=content,
        status=ProactiveMessageStatus.pending,
        due_at=now,
        delivered_at=now,
    )
    db.add(message)
    if commit:
        await db.commit()

    try:
        from app.services.sse_broadcaster import get_broadcaster

        await get_broadcaster().broadcast(
            "proactive_message",
            {
                "id": message.id,
                "session_id": message.session_id,
                "content": message.content_redacted,
                "source": source.value,
                "source_entity_id": source_entity_id,
            },
            user_id=user.id,
        )
    except Exception:
        logger.warning(
            "Proactive SSE broadcast failed for user %s (non-blocking)",
            user.id,
            exc_info=True,
        )

    try:
        from app.core.metrics import proactive_messages_delivered_total

        proactive_messages_delivered_total.labels(source=source.value).inc()
    except Exception:
        pass
    return message


# ---- Scan: no-activity nudge + quests-ready -----------------------------


async def _user_in_quiet_hours(user: User, now: datetime) -> bool:
    """True when the user's local wall clock is inside their quiet hours."""
    prefs = user.preferences
    if not prefs or prefs.notification_quiet_hours_start is None:
        return False
    from app.services.plan_followup_service import _in_quiet_hours, _user_timezone

    now_local = now.astimezone(_user_timezone(prefs.preferred_timezone))
    return _in_quiet_hours(
        now_local,
        prefs.notification_quiet_hours_start,
        prefs.notification_quiet_hours_end,
    )


async def _last_activity(user: User) -> Optional[datetime]:
    """Latest profile/user activity date (chat timestamp merged in by the scan)."""
    candidates: list[datetime] = []
    profile_date = getattr(user.profile, "last_activity_date", None)
    if profile_date:
        candidates.append(datetime.combine(profile_date, datetime.min.time(), tzinfo=timezone.utc))
    if user.last_activity_date:
        candidates.append(
            datetime.combine(user.last_activity_date, datetime.min.time(), tzinfo=timezone.utc)
        )
    return max(candidates) if candidates else None


async def _last_chat_timestamp(db: AsyncSession, user_id: int) -> Optional[datetime]:
    from app.domains.mental_health.models import Conversation

    result = await db.execute(
        select(Conversation.timestamp)
        .where(Conversation.user_id == user_id)
        .order_by(Conversation.timestamp.desc())
        .limit(1)
    )
    ts = result.scalar_one_or_none()
    if ts is not None and ts.tzinfo is None:
        ts = ts.replace(tzinfo=timezone.utc)
    return ts


async def _quest_engaged_recently(
    db: AsyncSession, user_id: int, *, days: int
) -> bool:
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(QuestInstance.id)
        .where(QuestInstance.user_id == user_id, QuestInstance.issued_at >= cutoff)
        .limit(1)
    )
    return result.scalar_one_or_none() is not None


async def run_proactive_trigger_scan(db: AsyncSession, *, now: Optional[datetime] = None) -> Dict[str, Any]:
    """Daily scan: no-activity nudges + quests-ready pings.

    Eligibility per user: ``is_active`` + ``consent_proactive_chat`` + the
    48h global cap + per-trigger cooldown + not currently inside their quiet
    hours. Returns a counts summary for the scheduler log.
    """
    now = now or datetime.now(timezone.utc)
    if not settings.proactive_triggers_enabled:
        return {"skipped": "disabled"}

    users = (
        await db.execute(
            select(User)
            .where(
                User.is_active == True,  # noqa: E712
                User.consent_proactive_chat == True,  # noqa: E712
            )
            .options(selectinload(User.profile), selectinload(User.preferences))
        )
    ).scalars().all()

    summary: Dict[str, Any] = {
        "users_checked": 0,
        "nudges_sent": 0,
        "quests_pings_sent": 0,
        "skipped_quiet_hours": 0,
    }

    for user in users:
        summary["users_checked"] += 1

        if await _user_in_quiet_hours(user, now):
            summary["skipped_quiet_hours"] += 1
            continue

        global_cap = await _has_recent_proactive(db, user.id)

        # --- 1. No-activity nudge ---
        nudge_recent = await _has_recent_source(
            db, user.id, ProactiveMessageSource.no_activity_nudge, days=NUDGE_COOLDOWN_DAYS
        )
        last_activity = await _last_activity(user)
        chat_ts = await _last_chat_timestamp(db, user.id)
        if chat_ts is not None and (last_activity is None or chat_ts > last_activity):
            last_activity = chat_ts

        if should_send_no_activity_nudge(
            last_activity=last_activity,
            now=now,
            recent_nudge=nudge_recent,
            recent_proactive=global_cap,
        ):
            await _deliver(
                db,
                user=user,
                source=ProactiveMessageSource.no_activity_nudge,
                content=NO_ACTIVITY_NUDGE_TEXT,
                session_id=f"proactive-nudge-{user.id}",
            )
            summary["nudges_sent"] += 1
            global_cap = True  # the cap is now spent for this user

        # --- 2. Quests-ready ping ---
        if global_cap:
            continue
        quests_recent = await _has_recent_source(
            db, user.id, ProactiveMessageSource.quests_ready, days=QUESTS_READY_COOLDOWN_DAYS
        )
        quest_engaged = await _quest_engaged_recently(
            db, user.id, days=QUESTS_ACTIVE_WINDOW_DAYS
        )
        if should_send_quests_ready(
            quest_engaged=quest_engaged,
            recent_ping=quests_recent,
            recent_proactive=global_cap,
        ):
            await _deliver(
                db,
                user=user,
                source=ProactiveMessageSource.quests_ready,
                content=QUESTS_READY_TEXT,
                session_id=f"proactive-quests-{user.id}",
            )
            summary["quests_pings_sent"] += 1

    await db.commit()
    return summary


# ---- Screening follow-up (durable, autopilot two-phase) ------------------


async def schedule_screening_followup(
    db: AsyncSession,
    *,
    user_id: int,
    submission_id: Optional[int],
    instrument: str,
) -> Optional[AutopilotAction]:
    """Enqueue a durable follow-up action ~3 days after a moderate+ submission.

    Quiet hours push the due time to the window end (same as plan follow-ups).
    Caller commits; failures are the route's concern (non-blocking there).
    """
    from app.domains.mental_health.models.autopilot_actions import AutopilotActionType
    from app.domains.mental_health.services.autopilot_action_service import (
        build_idempotency_key,
        enqueue_action,
    )
    from app.models import UserPreferences
    from app.services.plan_followup_service import adjust_for_quiet_hours

    prefs = (
        await db.execute(
            select(UserPreferences).where(UserPreferences.user_id == user_id)
        )
    ).scalar_one_or_none()
    due_at = adjust_for_quiet_hours(
        datetime.now(timezone.utc) + timedelta(days=FOLLOWUP_DELAY_DAYS),
        quiet_start=prefs.notification_quiet_hours_start if prefs else None,
        quiet_end=prefs.notification_quiet_hours_end if prefs else None,
        tz_name=prefs.preferred_timezone if prefs else None,
    )
    action = await enqueue_action(
        db,
        action_type=AutopilotActionType.screening_followup,
        risk_level="low",
        idempotency_key=build_idempotency_key(
            f"screening_followup:{user_id}:{submission_id if submission_id else instrument}"
        ),
        payload_json={
            "user_id": user_id,
            "submission_id": submission_id,
            "instrument": instrument,
        },
        commit=False,
    )
    # Same contract as plan follow-ups: the worker only claims actions whose
    # next_retry_at has passed, so the quiet-hours-adjusted due time rides on
    # the action row.
    action.next_retry_at = due_at
    return action


async def deliver_screening_followup(db: AsyncSession, action: AutopilotAction) -> Dict[str, Any]:
    """Worker handler: deliver the post-screening follow-up message.

    Guardrail skips return ``{"skipped": <reason>}`` and are marked confirmed
    by the worker — a skipped follow-up must never retry.
    """
    payload = action.payload_json or {}
    user_id = int(payload.get("user_id", 0))
    instrument = str(payload.get("instrument") or "screening")
    submission_id = payload.get("submission_id")

    if not user_id:
        return {"skipped": "no_user_id"}

    user = (
        await db.execute(select(User).where(User.id == user_id))
    ).scalar_one_or_none()
    if not user:
        return {"skipped": "user_not_found"}
    if not bool(user.consent_proactive_chat):
        return {"skipped": "consent_not_granted"}
    if await _has_recent_proactive(db, user_id):
        return {"skipped": "frequency_cap_proactive"}
    if await _has_recent_source(
        db, user_id, ProactiveMessageSource.screening_followup, days=FOLLOWUP_COOLDOWN_DAYS
    ):
        return {"skipped": "cooldown_screening_followup"}

    # Skip when a newer submission exists — they already re-took the instrument.
    created_after = getattr(action, "created_at", None)
    if created_after is not None:
        newer = (
            await db.execute(
                select(FormalScreeningSubmission.id)
                .where(
                    FormalScreeningSubmission.user_id == user_id,
                    FormalScreeningSubmission.created_at > created_after,
                )
                .limit(1)
            )
        ).scalar_one_or_none()
        if newer is not None:
            return {"skipped": "newer_submission_exists"}

    message = await _deliver(
        db,
        user=user,
        source=ProactiveMessageSource.screening_followup,
        content=SCREENING_FOLLOWUP_TEXT.format(instrument=instrument),
        session_id=f"proactive-screening-{user_id}",
        source_entity_id=int(submission_id) if submission_id else None,
    )
    await db.commit()
    return {
        "delivered": True,
        "proactive_message_id": message.id,
        "status": "confirmed",
    }
