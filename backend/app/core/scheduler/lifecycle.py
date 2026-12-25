"""APScheduler instance, job IDs, and startup/shutdown lifecycle."""
from __future__ import annotations

import logging
import sys

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.core.scheduler.analytics_jobs import (
    _parse_bool_env,
    compute_retention_cohort_metrics,
    generate_weekly_ia_report,
)
from app.core.scheduler.clinical_jobs import (
    check_sla_breaches,
    detect_screening_trends,
    send_counselor_reminders,
    sweep_intervention_assignments,
)
from app.core.scheduler.locks import _with_distributed_lock as _default_lock
from app.core.scheduler.proactive_jobs import (
    run_proactive_trigger_scan_job,
    send_proactive_checkins,
    send_weekly_self_report_checkins,
)

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler(timezone="Asia/Jakarta")

CHECKIN_JOB_ID = "proactive_checkin_job"
TREND_DETECTION_JOB_ID = "trend_detection_job"
WEEKLY_IA_REPORT_JOB_ID = "weekly_ia_report_job"
RETENTION_COHORT_JOB_ID = "retention_cohort_job"
COUNSELOR_REMINDER_JOB_ID = "counselor_reminder_job"
SLA_SCAN_JOB_ID = "sla_breach_scan"
WEEKLY_SELF_REPORT_JOB_ID = "weekly_self_report_job"
ASSIGNMENT_SWEEP_JOB_ID = "assignment_sweep_job"
PROACTIVE_TRIGGER_SCAN_JOB_ID = "proactive_trigger_scan_job"


def _resolve_symbol(name: str, default):
    pkg = sys.modules.get("app.core.scheduler")
    if pkg is not None and hasattr(pkg, name):
        return getattr(pkg, name)
    return default


def start_scheduler() -> None:
    """Adds all scheduled jobs and starts the scheduler."""
    active_scheduler = _resolve_symbol("scheduler", scheduler)
    lock_decorator = _resolve_symbol("_with_distributed_lock", _default_lock)

    if active_scheduler.running:
        logger.info("APScheduler already running.")
        return

    active_scheduler.add_job(
        lock_decorator(CHECKIN_JOB_ID)(
            _resolve_symbol("send_proactive_checkins", send_proactive_checkins)
        ),
        trigger="cron",
        hour=10,
        minute=0,
        id=CHECKIN_JOB_ID,
        replace_existing=True,
        misfire_grace_time=3600,
    )
    logger.info(f"Scheduled job '{CHECKIN_JOB_ID}' with trigger: cron[hour=10, minute=0]")

    active_scheduler.add_job(
        lock_decorator(f"{CHECKIN_JOB_ID}_evening")(
            _resolve_symbol("send_proactive_checkins", send_proactive_checkins)
        ),
        trigger="cron",
        hour=19,
        minute=0,
        id=f"{CHECKIN_JOB_ID}_evening",
        replace_existing=True,
        misfire_grace_time=3600,
    )
    logger.info(f"Scheduled job '{CHECKIN_JOB_ID}_evening' with trigger: cron[hour=19, minute=0]")

    active_scheduler.add_job(
        lock_decorator(TREND_DETECTION_JOB_ID)(
            _resolve_symbol("detect_screening_trends", detect_screening_trends)
        ),
        trigger="cron",
        hour="0,6,12,18",
        minute=30,
        id=TREND_DETECTION_JOB_ID,
        replace_existing=True,
        misfire_grace_time=3600,
    )
    logger.info(f"Scheduled job '{TREND_DETECTION_JOB_ID}' with trigger: cron[hour=0,6,12,18, minute=30]")

    active_scheduler.add_job(
        lock_decorator(PROACTIVE_TRIGGER_SCAN_JOB_ID)(
            _resolve_symbol("run_proactive_trigger_scan_job", run_proactive_trigger_scan_job)
        ),
        trigger="cron",
        hour=8,
        minute=30,
        id=PROACTIVE_TRIGGER_SCAN_JOB_ID,
        replace_existing=True,
        misfire_grace_time=3600,
    )
    logger.info(f"Scheduled job '{PROACTIVE_TRIGGER_SCAN_JOB_ID}' with trigger: cron[hour=8, minute=30]")

    active_scheduler.add_job(
        lock_decorator(WEEKLY_IA_REPORT_JOB_ID, ttl_seconds=1800)(
            _resolve_symbol("generate_weekly_ia_report", generate_weekly_ia_report)
        ),
        trigger="cron",
        day_of_week="sun",
        hour=2,
        minute=0,
        id=WEEKLY_IA_REPORT_JOB_ID,
        replace_existing=True,
        misfire_grace_time=3600,
    )
    logger.info(f"Scheduled job '{WEEKLY_IA_REPORT_JOB_ID}' with trigger: cron[day_of_week=sun, hour=2, minute=0]")

    if _parse_bool_env("ENABLE_RETENTION_COHORT_JOB", True):
        active_scheduler.add_job(
            lock_decorator(RETENTION_COHORT_JOB_ID, ttl_seconds=1800)(
                _resolve_symbol(
                    "compute_retention_cohort_metrics", compute_retention_cohort_metrics
                )
            ),
            trigger="cron",
            hour=1,
            minute=30,
            id=RETENTION_COHORT_JOB_ID,
            replace_existing=True,
            misfire_grace_time=3600,
        )
        logger.info(
            "Scheduled job '%s' with trigger: cron[hour=1, minute=30]",
            RETENTION_COHORT_JOB_ID,
        )
    else:
        logger.info("Retention cohort job disabled by ENABLE_RETENTION_COHORT_JOB")

    active_scheduler.add_job(
        lock_decorator(COUNSELOR_REMINDER_JOB_ID)(
            _resolve_symbol("send_counselor_reminders", send_counselor_reminders)
        ),
        trigger="cron",
        hour=9,
        minute=0,
        id=COUNSELOR_REMINDER_JOB_ID,
        replace_existing=True,
        misfire_grace_time=3600,
    )
    logger.info(f"Scheduled job '{COUNSELOR_REMINDER_JOB_ID}' with trigger: cron[hour=9, minute=0]")

    active_scheduler.add_job(
        lock_decorator(SLA_SCAN_JOB_ID, ttl_seconds=300)(
            _resolve_symbol("check_sla_breaches", check_sla_breaches)
        ),
        trigger="interval",
        minutes=5,
        id=SLA_SCAN_JOB_ID,
        replace_existing=True,
        misfire_grace_time=120,
    )
    logger.info(f"Scheduled job '{SLA_SCAN_JOB_ID}' with trigger: interval[minutes=5]")

    active_scheduler.add_job(
        lock_decorator(WEEKLY_SELF_REPORT_JOB_ID)(
            _resolve_symbol("send_weekly_self_report_checkins", send_weekly_self_report_checkins)
        ),
        trigger="cron",
        day_of_week="sun",
        hour=10,
        minute=0,
        id=WEEKLY_SELF_REPORT_JOB_ID,
        replace_existing=True,
        misfire_grace_time=3600,
    )
    logger.info(
        f"Scheduled job '{WEEKLY_SELF_REPORT_JOB_ID}' with trigger: cron[day_of_week=sun, hour=10, minute=0]"
    )

    active_scheduler.add_job(
        lock_decorator(ASSIGNMENT_SWEEP_JOB_ID)(
            _resolve_symbol("sweep_intervention_assignments", sweep_intervention_assignments)
        ),
        trigger="cron",
        hour=3,
        minute=30,
        id=ASSIGNMENT_SWEEP_JOB_ID,
        replace_existing=True,
        misfire_grace_time=3600,
    )
    logger.info(
        f"Scheduled job '{ASSIGNMENT_SWEEP_JOB_ID}' with trigger: cron[hour=3, minute=30]"
    )

    try:
        active_scheduler.start()
        logger.info("APScheduler started successfully with enhanced proactive features.")
    except Exception as e:
        logger.error(f"Failed to start APScheduler: {e}", exc_info=True)


def shutdown_scheduler() -> None:
    """Shuts down the scheduler gracefully."""
    active_scheduler = _resolve_symbol("scheduler", scheduler)
    if active_scheduler.running:
        logger.info("Shutting down APScheduler...")
        active_scheduler.shutdown()
        logger.info("APScheduler shut down.")
