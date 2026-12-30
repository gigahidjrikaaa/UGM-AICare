"""Early-warning pass orchestration: profile updates, counselor alerts, and check-ins."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.models import (
    ConversationRiskAssessment,
    UserScreeningProfile,
)

from .constants import PROACTIVE_CAP_DAYS, TRAJECTORY_CHECKIN_TEXT, WINDOW_DAYS

logger = logging.getLogger(__name__)


async def _send_proactive_checkin(db: AsyncSession, user_id: int) -> bool:
    """Deliver the in-app early-warning check-in; respects consent + caps."""
    from app.models.proactive_message import (
        ProactiveMessage,
        ProactiveMessageSource,
        ProactiveMessageStatus,
    )
    from app.models.user import User

    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    if user is None or not bool(user.consent_proactive_chat):
        return False

    cap_cutoff = datetime.now(timezone.utc) - timedelta(days=PROACTIVE_CAP_DAYS)
    recent = (
        await db.execute(
            select(ProactiveMessage.id)
            .where(
                ProactiveMessage.user_id == user_id,
                ProactiveMessage.created_at >= cap_cutoff,
                ProactiveMessage.status.in_(
                    [ProactiveMessageStatus.pending, ProactiveMessageStatus.read]
                ),
            )
            .limit(1)
        )
    ).scalar_one_or_none()
    if recent is not None:
        return False

    message = ProactiveMessage(
        id=str(uuid4()),
        user_id=user_id,
        source=ProactiveMessageSource.trajectory_checkin,
        source_entity_id=None,
        session_id=f"proactive-trajectory-{user_id}",
        content_redacted=TRAJECTORY_CHECKIN_TEXT,
        status=ProactiveMessageStatus.pending,
        due_at=datetime.now(timezone.utc),
        delivered_at=datetime.now(timezone.utc),
    )
    db.add(message)
    await db.flush()

    try:
        from app.services.sse_broadcaster import get_broadcaster

        await get_broadcaster().broadcast(
            "proactive_message",
            {
                "id": message.id,
                "session_id": message.session_id,
                "content": message.content_redacted,
                "source": ProactiveMessageSource.trajectory_checkin.value,
                "source_entity_id": None,
                "created_at": message.created_at.isoformat() if message.created_at else None,
            },
            user_id=user_id,
        )
    except Exception as exc:
        logger.warning(
            "trajectory_checkin SSE broadcast failed for user %s (row persisted): %s",
            user_id,
            exc,
        )
    return True


async def detect_risk_trajectory_declines(
    db: AsyncSession,
    *,
    window_days: int = WINDOW_DAYS,
    alert: bool = True,
) -> Dict[str, Any]:
    """Run the early-warning pass over all active users; returns a summary."""
    import app.services.screening_trajectory_service as _pkg
    from app.models.user import User

    now = datetime.now(timezone.utc)
    since = now - timedelta(days=window_days)

    candidate_rows = (
        await db.execute(
            select(UserScreeningProfile.user_id)
            .join(User, User.id == UserScreeningProfile.user_id)
            .where(User.is_active == True)  # noqa: E712
        )
    ).scalars().all()
    assessment_user_ids = (
        await db.execute(
            select(ConversationRiskAssessment.user_id)
            .where(
                ConversationRiskAssessment.created_at >= since,
                ConversationRiskAssessment.user_id.is_not(None),
            )
            .distinct()
        )
    ).scalars().all()

    user_ids = sorted(
        set(candidate_rows) | set(int(uid) for uid in assessment_user_ids if uid is not None)
    )

    summary: Dict[str, Any] = {
        "users_checked": len(user_ids),
        "deteriorating": 0,
        "alerts_sent": 0,
        "checkins_sent": 0,
    }

    from . import queries as _default_queries

    use_batch_points = _pkg._collect_points is _default_queries._collect_points
    points_by_user: Dict[int, list] = (
        await _default_queries._collect_points_batch(db, user_ids, since)
        if use_batch_points
        else {}
    )

    deteriorating_entries: list[tuple[int, Dict[str, Any]]] = []
    for user_id in user_ids:
        try:
            points = (
                points_by_user.get(user_id, [])
                if use_batch_points
                else await _pkg._collect_points(db, user_id, since)
            )
            trajectory = _pkg.compute_trajectory(points)
            if trajectory["direction"] == "worsening":
                deteriorating_entries.append((user_id, trajectory))
        except Exception as exc:
            logger.error(
                "trajectory detection failed for user %s: %s", user_id, exc, exc_info=True
            )
            continue

    deteriorating_ids = [uid for uid, _ in deteriorating_entries]
    profiles_by_user: Dict[int, UserScreeningProfile] = {}
    if deteriorating_ids:
        profile_rows = (
            await db.execute(
                select(UserScreeningProfile).where(
                    UserScreeningProfile.user_id.in_(deteriorating_ids)
                )
            )
        ).scalars().all()
        profiles_by_user = {int(row.user_id): row for row in profile_rows}

    alerted_entries: list[tuple[int, Dict[str, Any]]] = []
    now_iso = now.isoformat()
    for user_id, trajectory in deteriorating_entries:
        try:
            profile_row = profiles_by_user.get(user_id)

            existing_trend: Optional[Dict[str, Any]] = None
            if profile_row is not None and profile_row.profile_data:
                existing_trend = profile_row.profile_data.get("trend")

            summary["deteriorating"] += 1
            should_alert = alert and not _pkg._has_recent_alert(existing_trend)

            trend_record = {
                "direction": trajectory["direction"],
                "delta": trajectory["delta"],
                "slope_per_week": trajectory["slope_per_week"],
                "points": trajectory["n"],
                "window_days": window_days,
                "basis": "conversation_risk_assessments+formal_instruments",
                "computed_at": now_iso,
            }
            if should_alert:
                trend_record["last_alerted_at"] = now_iso

            if profile_row is not None:
                profile_data = dict(profile_row.profile_data or {})
                profile_data["trend"] = trend_record
                profile_data["risk_trajectory"] = "worsening"
                profile_row.profile_data = profile_data
                profile_row.updated_at = now
                if should_alert:
                    profile_row.requires_attention = True
            else:
                db.add(
                    UserScreeningProfile(
                        user_id=user_id,
                        profile_data={
                            "trend": trend_record,
                            "risk_trajectory": "worsening",
                        },
                        overall_risk="mild",
                        requires_attention=should_alert,
                    )
                )

            if should_alert:
                alerted_entries.append((user_id, trajectory))
        except Exception as exc:
            logger.error(
                "trajectory profile update failed for user %s: %s", user_id, exc, exc_info=True
            )
            continue

    if deteriorating_entries:
        await db.flush()

    alerted_user_ids = [uid for uid, _ in alerted_entries]
    use_batch_checkin = _pkg._send_proactive_checkin is _send_proactive_checkin
    consented_ids: set[int] = set()
    capped_ids: set[int] = set()
    if use_batch_checkin and alerted_user_ids:
        from app.models.proactive_message import (
            ProactiveMessage,
            ProactiveMessageStatus,
        )

        consented_rows = (
            await db.execute(
                select(User.id).where(
                    User.id.in_(alerted_user_ids),
                    User.consent_proactive_chat == True,  # noqa: E712
                )
            )
        ).scalars().all()
        consented_ids = {int(uid) for uid in consented_rows if uid is not None}

        if consented_ids:
            cap_cutoff = datetime.now(timezone.utc) - timedelta(days=PROACTIVE_CAP_DAYS)
            capped_rows = (
                await db.execute(
                    select(ProactiveMessage.user_id)
                    .where(
                        ProactiveMessage.user_id.in_(list(consented_ids)),
                        ProactiveMessage.created_at >= cap_cutoff,
                        ProactiveMessage.status.in_(
                            [ProactiveMessageStatus.pending, ProactiveMessageStatus.read]
                        ),
                    )
                    .distinct()
                )
            ).scalars().all()
            capped_ids = {int(uid) for uid in capped_rows if uid is not None}

    pending_checkins: list[tuple[int, Any]] = []
    for user_id, trajectory in alerted_entries:
        try:
            summary["alerts_sent"] += 1
            if alert:
                try:
                    from app.models.alerts import AlertSeverity
                    from app.services.event_sse_bridge import (
                        create_user_risk_counselor_alert,
                    )

                    await create_user_risk_counselor_alert(
                        user_id=user_id,
                        title="Deteriorating Trend Detected",
                        message=(
                            f"Cross-conversation risk trajectory worsened over the "
                            f"last {window_days} days (Δ {trajectory['delta']:+.2f} "
                            f"levels, slope {trajectory['slope_per_week']:+.2f}/week "
                            f"over {trajectory['n']} points). Review the profile."
                        ),
                        severity=AlertSeverity.HIGH,
                        detail={"user_id": user_id, **trajectory},
                    )
                except Exception as exc:
                    logger.error(
                        "trajectory counselor alert failed for user %s: %s",
                        user_id,
                        exc,
                        exc_info=True,
                    )

            if use_batch_checkin:
                if user_id in consented_ids and user_id not in capped_ids:
                    from app.models.proactive_message import (
                        ProactiveMessage,
                        ProactiveMessageSource,
                        ProactiveMessageStatus,
                    )

                    msg_now = datetime.now(timezone.utc)
                    message = ProactiveMessage(
                        id=str(uuid4()),
                        user_id=user_id,
                        source=ProactiveMessageSource.trajectory_checkin,
                        source_entity_id=None,
                        session_id=f"proactive-trajectory-{user_id}",
                        content_redacted=TRAJECTORY_CHECKIN_TEXT,
                        status=ProactiveMessageStatus.pending,
                        due_at=msg_now,
                        delivered_at=msg_now,
                    )
                    db.add(message)
                    pending_checkins.append((user_id, message))
                    summary["checkins_sent"] += 1
            elif await _pkg._send_proactive_checkin(db, user_id):
                summary["checkins_sent"] += 1
        except Exception as exc:
            logger.error(
                "trajectory alert/checkin failed for user %s: %s", user_id, exc, exc_info=True
            )
            continue

    if pending_checkins:
        from app.models.proactive_message import ProactiveMessageSource

        await db.flush()
        try:
            from app.services.sse_broadcaster import get_broadcaster

            broadcaster = get_broadcaster()
            for uid, message in pending_checkins:
                try:
                    await broadcaster.broadcast(
                        "proactive_message",
                        {
                            "id": message.id,
                            "session_id": message.session_id,
                            "content": message.content_redacted,
                            "source": ProactiveMessageSource.trajectory_checkin.value,
                            "source_entity_id": None,
                            "created_at": message.created_at.isoformat() if message.created_at else None,
                        },
                        user_id=uid,
                    )
                except Exception as exc:
                    logger.warning(
                        "trajectory_checkin SSE broadcast failed for user %s (row persisted): %s",
                        uid,
                        exc,
                    )
        except Exception as exc:
            logger.warning("trajectory_checkin broadcaster unavailable: %s", exc)

    logger.info("Trajectory detection summary: %s", summary)
    return summary
