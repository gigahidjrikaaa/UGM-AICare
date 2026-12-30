"""Counselor recipient resolution and scoped alert persistence/broadcast."""
from __future__ import annotations

import hashlib
import logging
from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.domains.mental_health.models import Case, Counselor
from app.models.alerts import AlertSeverity, AlertType
from app.models.user import User as UserModel
from app.services.alert_service import AlertService
from app.services.sse_broadcaster import get_broadcaster

logger = logging.getLogger(__name__)


async def _resolve_recipient_user_ids(
    assigned_to: str | None = None,
    case_id: str | None = None,
) -> list[int]:
    recipient_ids: set[int] = set()

    async with AsyncSessionLocal() as db:
        assigned_value = (assigned_to or "").strip() or None
        if not assigned_value and case_id:
            try:
                case_uuid = UUID(str(case_id))
                case = (await db.execute(select(Case).where(Case.id == case_uuid))).scalar_one_or_none()
                if case and case.assigned_to:
                    assigned_value = str(case.assigned_to)
            except Exception:
                assigned_value = None

        if assigned_value:
            try:
                counselor_id = int(assigned_value)
            except ValueError:
                counselor_id = None

            if counselor_id is not None:
                profile = (
                    await db.execute(select(Counselor).where(Counselor.id == counselor_id))
                ).scalar_one_or_none()
                if profile and profile.user_id is not None:
                    recipient_ids.add(int(profile.user_id))

    return sorted(recipient_ids)


async def _create_counselor_alert(
    *,
    title: str,
    message: str,
    severity: AlertSeverity,
    case_id: str | None,
    recipient_user_ids: list[int],
    alert_type: AlertType = AlertType.CASE_UPDATED,
) -> None:
    if not recipient_user_ids:
        return

    # The counselor cases page honors ?highlight=<case_id> (not ?case_id=).
    link = f"/counselor/cases?highlight={case_id}" if case_id else "/counselor/cases"
    metadata = {
        "audience": "counselor",
        "recipient_user_ids": recipient_user_ids,
        "case_id": case_id,
    }

    alert_id = None
    async with AsyncSessionLocal() as db:
        alert_service = AlertService(db)
        alert = await alert_service.create_alert(
            alert_type=alert_type,
            severity=severity,
            title=title,
            message=message,
            link=link,
            alert_metadata=metadata,
        )
        alert_id = str(alert.id) if alert is not None else None

    # Push: notify each recipient counselor's open connections instantly.
    try:
        payload = {
            "alert_id": alert_id,
            "alert_type": alert_type.value if hasattr(alert_type, "value") else str(alert_type),
            "severity": severity.value if hasattr(severity, "value") else str(severity),
            "title": title,
            "message": message,
            "link": link,
            "case_id": case_id,
        }
        broadcaster = get_broadcaster()
        for recipient_user_id in recipient_user_ids:
            await broadcaster.broadcast("counselor_alert", payload, user_id=recipient_user_id)
    except Exception as broadcast_exc:
        logger.warning(
            "counselor_alert SSE broadcast failed (alert row persisted): %s",
            broadcast_exc,
        )


async def resolve_counselors_for_user(user_id: int) -> list[int]:
    """Resolve counselor user_ids who should hear about a user's risk signal.

    Priority: assignees (counselors AND peer supporters) of the user's active
    (new/in_progress/waiting) cases. When the user has no active case, fall back
    to every active counselor so a first crisis signal is never silently dropped.
    """
    user_hash = hashlib.sha256(f"user_{user_id}".encode()).hexdigest()[:16]

    recipient_ids: set[int] = set()
    async with AsyncSessionLocal() as db:
        active_statuses = ("new", "in_progress", "waiting")
        cases = (
            await db.execute(
                select(Case)
                .where(
                    Case.user_hash == user_hash,
                    Case.status.in_(active_statuses),
                    Case.assigned_to.is_not(None),
                )
                .limit(10)
            )
        ).scalars().all()
        counselor_ids: list[int] = []
        for case in cases:
            try:
                counselor_ids.append(int(str(case.assigned_to)))
            except ValueError:
                continue
        if counselor_ids:
            profile_user_ids = (
                await db.execute(
                    select(Counselor.user_id).where(
                        Counselor.id.in_(list(set(counselor_ids))),
                        Counselor.user_id.is_not(None),
                    )
                )
            ).scalars().all()
            for uid in profile_user_ids:
                if uid is not None:
                    recipient_ids.add(int(uid))

        if not recipient_ids:
            cutoff = (datetime.now(timezone.utc) - timedelta(days=90)).date()
            counselor_rows = (
                await db.execute(
                    select(UserModel.id)
                    .join(Counselor, Counselor.user_id == UserModel.id)
                    .where(
                        UserModel.is_active == True,  # noqa: E712
                        UserModel.last_activity_date >= cutoff,
                    )
                    .limit(50)
                )
            ).scalars().all()
            recipient_ids.update(int(uid) for uid in counselor_rows)

    return sorted(recipient_ids)


async def create_user_risk_counselor_alert(
    *,
    user_id: int,
    title: str,
    message: str,
    severity: AlertSeverity,
    detail: dict | None = None,
    link: str = "/counselor/patients",
) -> bool:
    """Create a counselor-scoped alert about a user-level risk signal.

    Used by the formal-instrument crisis path and the trajectory
    early-warning job. Returns True when at least one counselor was reached.
    """
    import app.services.event_sse_bridge as _pkg

    try:
        recipient_user_ids = await _pkg.resolve_counselors_for_user(user_id)
    except Exception as exc:
        logger.warning("counselor resolution failed for user %s: %s", user_id, exc)
        recipient_user_ids = []

    if not recipient_user_ids:
        return False

    await _pkg._create_counselor_alert(
        title=title,
        message=message,
        severity=severity,
        case_id=None,
        recipient_user_ids=recipient_user_ids,
        alert_type=AlertType.SYSTEM_NOTIFICATION,
    )
    if detail:
        logger.warning(
            "user risk alert: user=%s severity=%s detail=%s recipients=%s",
            user_id,
            severity.value,
            detail,
            recipient_user_ids,
        )
    return True
