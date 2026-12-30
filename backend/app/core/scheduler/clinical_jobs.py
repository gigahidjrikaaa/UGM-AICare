"""Clinical escalation, trend detection, SLA, and assignment sweep jobs."""
from __future__ import annotations

import asyncio
import logging
import os
import sys
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.database import AsyncSessionLocal as _default_session_local
from app.utils.email_utils import send_email

logger = logging.getLogger(__name__)


def _get_session_factory():
    pkg = sys.modules.get("app.core.scheduler")
    if pkg is not None and hasattr(pkg, "AsyncSessionLocal"):
        return pkg.AsyncSessionLocal
    return _default_session_local


async def detect_screening_trends() -> None:
    """Scheduled job: cross-conversation risk-trajectory early warning."""
    logger.info("Scheduler: Running screening trend detection job...")
    session_factory = _get_session_factory()
    async with session_factory() as db:
        try:
            from app.services.screening_trajectory_service import (
                detect_risk_trajectory_declines,
            )

            summary = await detect_risk_trajectory_declines(db)
            await db.commit()
            logger.info("Scheduler: Trend detection complete: %s", summary)
        except Exception as e:
            logger.error(f"Scheduler: Error during trend detection: {e}", exc_info=True)
            await db.rollback()


async def send_counselor_reminders() -> None:
    """Scheduled job to remind assigned counselors about stale cases (3+ days)."""
    logger.info("Scheduler: Running counselor reminder job...")
    session_factory = _get_session_factory()
    async with session_factory() as db:
        try:
            from app.domains.mental_health.models.appointments import Counselor
            from app.domains.mental_health.models.cases import Case, CaseStatusEnum
            from app.models.alerts import AlertSeverity, AlertType
            from app.services.alert_service import get_alert_service

            now = datetime.now()
            stale_threshold = now - timedelta(days=3)

            stmt = select(Case).where(
                Case.status.in_([CaseStatusEnum.new, CaseStatusEnum.in_progress]),
                Case.assigned_to.isnot(None),
                Case.updated_at < stale_threshold,
            )
            result = await db.execute(stmt)
            stale_cases = result.scalars().all()

            if not stale_cases:
                logger.info("Scheduler: No stale cases found for counselor reminders.")
                return

            app_url = os.getenv("NEXTAUTH_URL", "http://localhost:4000")
            reminders_sent = 0
            alert_service = get_alert_service(db)

            counselor_ids: set[int] = set()
            for case in stale_cases:
                try:
                    counselor_ids.add(int(case.assigned_to))
                except (TypeError, ValueError):
                    continue

            counselors_by_id: dict[int, Counselor] = {}
            if counselor_ids:
                psych_stmt = (
                    select(Counselor)
                    .options(joinedload(Counselor.user))
                    .where(Counselor.id.in_(list(counselor_ids)))
                )
                psych_result = await db.execute(psych_stmt)
                counselors_by_id = {
                    int(c.id): c for c in psych_result.scalars().all()
                }

            for case in stale_cases:
                try:
                    try:
                        counselor_id = int(case.assigned_to)
                    except (TypeError, ValueError):
                        counselor_id = None
                    counselor = (
                        counselors_by_id.get(counselor_id)
                        if counselor_id is not None
                        else None
                    )

                    if not counselor or not counselor.user:
                        logger.warning(
                            f"Scheduler: Cannot resolve counselor for case {case.id} "
                            f"(assigned_to={case.assigned_to}) - skipping."
                        )
                        continue

                    counselor_user = counselor.user
                    days_stale = max(1, int((now - case.updated_at).days))

                    await alert_service.create_alert(
                        alert_type=AlertType.SYSTEM_NOTIFICATION,
                        severity=AlertSeverity.MEDIUM,
                        title="Case Requires Your Attention",
                        message=(
                            f"Case {str(case.id)[:8]} (status: {case.status.value}, "
                            f"severity: {case.severity.value}) has not been updated in "
                            f"{days_stale} day(s). Please review and follow up with the student."
                        ),
                        alert_metadata={
                            "case_id": str(case.id),
                            "case_status": case.status.value,
                            "case_severity": case.severity.value,
                            "days_stale": days_stale,
                            "counselor_id": case.assigned_to,
                            "reminder_type": "counselor_case_reminder",
                        },
                    )

                    if counselor_user.email:
                        counselor_name = (
                            getattr(counselor_user, "name", None)
                            or counselor.name
                            or "Counselor"
                        )
                        subject = f"[AICare] Reminder: Case {str(case.id)[:8]} needs follow-up"
                        html_body = (
                            f"<p>Dear {counselor_name},</p>"
                            f"<p>This is a reminder that case <strong>{str(case.id)[:8]}</strong> "
                            f"(severity: <strong>{case.severity.value}</strong>) assigned to you "
                            f"has not been updated in <strong>{days_stale} day(s)</strong>.</p>"
                            f"<p>Please log in to review and follow up with the student:</p>"
                            f"<p><a href='{app_url}/counselor/cases?highlight={case.id}'>View Case &rarr;</a></p>"
                            f"<p>Thank you,<br/>UGM AICare System</p>"
                        )
                        await asyncio.to_thread(
                            send_email,
                            recipient_email=counselor_user.email,
                            subject=subject,
                            html_content=html_body,
                        )

                    reminders_sent += 1
                    logger.info(
                        f"Scheduler: Sent counselor reminder for case {case.id} "
                        f"to counselor {case.assigned_to} ({days_stale}d stale)."
                    )
                except Exception as e:
                    logger.error(
                        f"Scheduler: Failed to send reminder for case {case.id}: {e}",
                        exc_info=True,
                    )

            logger.info(
                f"Scheduler: Counselor reminder job complete. "
                f"Stale cases: {len(stale_cases)}, Reminders sent: {reminders_sent}"
            )
        except Exception as e:
            logger.error(f"Scheduler: Error during counselor reminder job: {e}", exc_info=True)
            await db.rollback()


async def check_sla_breaches() -> None:
    """Publish SLA breach events for overdue open cases not yet notified."""
    from datetime import datetime as _dt
    from datetime import timezone as _tz

    from sqlalchemy import update as _update

    from app.domains.mental_health.models.cases import Case
    from app.services.event_bus import EventType, publish_event

    now = _dt.now(_tz.utc)
    session_factory = _get_session_factory()
    async with session_factory() as db:
        rows = (
            await db.execute(
                select(Case.id, Case.assigned_to, Case.sla_breach_at)
                .where(
                    Case.sla_breach_at.is_not(None),
                    Case.sla_breach_at < now,
                    Case.sla_breach_notified_at.is_(None),
                    Case.status.in_(["new", "in_progress", "waiting"]),
                )
                .limit(100)
            )
        ).all()

        if not rows:
            return

        notified_case_ids = []
        for case_id, assigned_to, breach_at in rows:
            try:
                await publish_event(
                    event_type=EventType.SLA_BREACH,
                    source_agent="system",
                    data={
                        "case_id": str(case_id),
                        "assigned_to": str(assigned_to) if assigned_to else "Unassigned",
                        "breach_time": breach_at.isoformat() if breach_at else None,
                    },
                )
                notified_case_ids.append(case_id)
                logger.warning(
                    "SLA breach detected: case=%s, assigned_to=%s, breach_at=%s",
                    case_id,
                    assigned_to,
                    breach_at,
                )
            except Exception as row_exc:
                logger.error("SLA breach handling failed for case %s: %s", case_id, row_exc)

        if notified_case_ids:
            await db.execute(
                _update(Case)
                .where(Case.id.in_(notified_case_ids))
                .values(sla_breach_notified_at=now)
            )

        await db.commit()


async def sweep_intervention_assignments() -> None:
    """Expire assignments that never received a post-intervention sample."""
    from app.core.settings import settings

    if not settings.jitai_enabled:
        return

    from app.services.intervention_outcome_service import expire_stale_assignments

    session_factory = _get_session_factory()
    try:
        async with session_factory() as db:
            expired = await expire_stale_assignments(db)
            await db.commit()
        logger.info("Scheduler: expired %s stale intervention assignment(s)", expired)
    except Exception as exc:
        logger.error("Scheduler: assignment sweep failed: %s", exc, exc_info=True)
