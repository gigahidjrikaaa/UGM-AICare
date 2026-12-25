"""Proactive Wellness Scheduler package."""
from __future__ import annotations

from app.core.scheduler.analytics_jobs import (
    _parse_bool_env,
    _parse_day_n_values,
    compute_retention_cohort_metrics,
    generate_weekly_ia_report,
)
from app.core.scheduler.clinical_jobs import (
    check_sla_breaches,
    detect_screening_trends,
    send_counselor_reminders,
    sweep_intervention_assignments,
)
from app.core.scheduler.lifecycle import (
    ASSIGNMENT_SWEEP_JOB_ID,
    CHECKIN_JOB_ID,
    COUNSELOR_REMINDER_JOB_ID,
    PROACTIVE_TRIGGER_SCAN_JOB_ID,
    RETENTION_COHORT_JOB_ID,
    SLA_SCAN_JOB_ID,
    TREND_DETECTION_JOB_ID,
    WEEKLY_IA_REPORT_JOB_ID,
    WEEKLY_SELF_REPORT_JOB_ID,
    scheduler,
    shutdown_scheduler,
    start_scheduler,
)
from app.core.scheduler.locks import (
    _DISTRIBUTED_LOCK_DEFAULT_TTL_SECONDS,
    _acquire_job_lock,
    _with_distributed_lock,
)
from app.core.scheduler.proactive_jobs import (
    MIN_HOURS_BETWEEN_CHECKINS,
    RISK_INACTIVITY_THRESHOLDS,
    get_personalized_message,
    run_proactive_trigger_scan_job,
    send_proactive_checkins,
    send_weekly_self_report_checkins,
    trigger_immediate_checkin,
)
from app.database import AsyncSessionLocal

__all__ = [
    "ASSIGNMENT_SWEEP_JOB_ID",
    "AsyncSessionLocal",
    "CHECKIN_JOB_ID",
    "COUNSELOR_REMINDER_JOB_ID",
    "MIN_HOURS_BETWEEN_CHECKINS",
    "PROACTIVE_TRIGGER_SCAN_JOB_ID",
    "RETENTION_COHORT_JOB_ID",
    "RISK_INACTIVITY_THRESHOLDS",
    "SLA_SCAN_JOB_ID",
    "TREND_DETECTION_JOB_ID",
    "WEEKLY_IA_REPORT_JOB_ID",
    "WEEKLY_SELF_REPORT_JOB_ID",
    "_DISTRIBUTED_LOCK_DEFAULT_TTL_SECONDS",
    "_acquire_job_lock",
    "_parse_bool_env",
    "_parse_day_n_values",
    "_with_distributed_lock",
    "check_sla_breaches",
    "compute_retention_cohort_metrics",
    "detect_screening_trends",
    "generate_weekly_ia_report",
    "get_personalized_message",
    "run_proactive_trigger_scan_job",
    "scheduler",
    "send_counselor_reminders",
    "send_proactive_checkins",
    "send_weekly_self_report_checkins",
    "shutdown_scheduler",
    "start_scheduler",
    "sweep_intervention_assignments",
    "trigger_immediate_checkin",
]
