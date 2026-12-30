"""Proactive message delivery, daily scan, and screening follow-up orchestration."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.domains.mental_health.models import FormalScreeningSubmission
from app.domains.mental_health.models.autopilot_actions import AutopilotAction
from app.models import User
from app.models.proactive_message import (
    ProactiveMessage,
    ProactiveMessageSource,
    ProactiveMessageStatus,
)

from .constants import (
    FOLLOWUP_COOLDOWN_DAYS,
    FOLLOWUP_DELAY_DAYS,
    NO_ACTIVITY_NUDGE_TEXT,
    NUDGE_COOLDOWN_DAYS,
    QUESTS_ACTIVE_WINDOW_DAYS,
    QUESTS_READY_COOLDOWN_DAYS,
    QUESTS_READY_TEXT,
    SCREENING_FOLLOWUP_TEXT,
)

logger = logging.getLogger(__name__)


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
    """Insert a pending ProactiveMessage and broadcast the SSE event."""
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


async def run_proactive_trigger_scan(
    db: AsyncSession, *, now: Optional[datetime] = None
) -> Dict[str, Any]:
    """Daily scan: no-activity nudges + quests-ready pings."""
    import app.services.proactive_triggers_service as _pkg

    now = now or datetime.now(timezone.utc)
    if not _pkg.settings.proactive_triggers_enabled:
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

    from . import queries as _default_queries

    eligible_users: list[User] = []
    for user in users:
        summary["users_checked"] += 1
        if await _pkg._user_in_quiet_hours(user, now):
            summary["skipped_quiet_hours"] += 1
            continue
        eligible_users.append(user)

    eligible_ids = [user.id for user in eligible_users]
    use_batch_proactive = _pkg._has_recent_proactive is _default_queries._has_recent_proactive
    use_batch_source = _pkg._has_recent_source is _default_queries._has_recent_source
    use_batch_chat = _pkg._last_chat_timestamp is _default_queries._last_chat_timestamp
    use_batch_quest = _pkg._quest_engaged_recently is _default_queries._quest_engaged_recently

    recent_proactive_ids = (
        await _default_queries._users_with_recent_proactive(db, eligible_ids)
        if use_batch_proactive
        else set()
    )
    recent_nudge_ids = (
        await _default_queries._users_with_recent_source(
            db, eligible_ids, ProactiveMessageSource.no_activity_nudge, days=NUDGE_COOLDOWN_DAYS
        )
        if use_batch_source
        else set()
    )
    recent_quests_ids = (
        await _default_queries._users_with_recent_source(
            db, eligible_ids, ProactiveMessageSource.quests_ready, days=QUESTS_READY_COOLDOWN_DAYS
        )
        if use_batch_source
        else set()
    )
    last_chat_by_user = (
        await _default_queries._last_chat_timestamps_batch(db, eligible_ids)
        if use_batch_chat
        else {}
    )
    quest_engaged_ids = (
        await _default_queries._users_quest_engaged_recently(
            db, eligible_ids, days=QUESTS_ACTIVE_WINDOW_DAYS
        )
        if use_batch_quest
        else set()
    )

    for user in eligible_users:
        global_cap = (
            user.id in recent_proactive_ids
            if use_batch_proactive
            else await _pkg._has_recent_proactive(db, user.id)
        )

        nudge_recent = (
            user.id in recent_nudge_ids
            if use_batch_source
            else await _pkg._has_recent_source(
                db, user.id, ProactiveMessageSource.no_activity_nudge, days=NUDGE_COOLDOWN_DAYS
            )
        )
        last_activity = await _pkg._last_activity(user)
        chat_ts = (
            last_chat_by_user.get(user.id)
            if use_batch_chat
            else await _pkg._last_chat_timestamp(db, user.id)
        )
        if chat_ts is not None and (last_activity is None or chat_ts > last_activity):
            last_activity = chat_ts

        if _pkg.should_send_no_activity_nudge(
            last_activity=last_activity,
            now=now,
            recent_nudge=nudge_recent,
            recent_proactive=global_cap,
        ):
            await _pkg._deliver(
                db,
                user=user,
                source=ProactiveMessageSource.no_activity_nudge,
                content=NO_ACTIVITY_NUDGE_TEXT,
                session_id=f"proactive-nudge-{user.id}",
            )
            summary["nudges_sent"] += 1
            global_cap = True

        if global_cap:
            continue
        quests_recent = (
            user.id in recent_quests_ids
            if use_batch_source
            else await _pkg._has_recent_source(
                db, user.id, ProactiveMessageSource.quests_ready, days=QUESTS_READY_COOLDOWN_DAYS
            )
        )
        quest_engaged = (
            user.id in quest_engaged_ids
            if use_batch_quest
            else await _pkg._quest_engaged_recently(
                db, user.id, days=QUESTS_ACTIVE_WINDOW_DAYS
            )
        )
        if _pkg.should_send_quests_ready(
            quest_engaged=quest_engaged,
            recent_ping=quests_recent,
            recent_proactive=global_cap,
        ):
            await _pkg._deliver(
                db,
                user=user,
                source=ProactiveMessageSource.quests_ready,
                content=QUESTS_READY_TEXT,
                session_id=f"proactive-quests-{user.id}",
            )
            summary["quests_pings_sent"] += 1

    await db.commit()
    return summary


async def schedule_screening_followup(
    db: AsyncSession,
    *,
    user_id: int,
    submission_id: Optional[int],
    instrument: str,
) -> Optional[AutopilotAction]:
    """Enqueue a durable follow-up action ~3 days after a moderate+ submission."""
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
    action.next_retry_at = due_at
    return action


async def deliver_screening_followup(
    db: AsyncSession, action: AutopilotAction
) -> Dict[str, Any]:
    """Worker handler: deliver the post-screening follow-up message."""
    import app.services.proactive_triggers_service as _pkg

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
    if await _pkg._has_recent_proactive(db, user_id):
        return {"skipped": "frequency_cap_proactive"}
    if await _pkg._has_recent_source(
        db, user_id, ProactiveMessageSource.screening_followup, days=FOLLOWUP_COOLDOWN_DAYS
    ):
        return {"skipped": "cooldown_screening_followup"}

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

    message = await _pkg._deliver(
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
