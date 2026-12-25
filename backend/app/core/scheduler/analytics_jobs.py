"""Weekly IA report and retention cohort materialization jobs."""
from __future__ import annotations

import logging
import os
import sys

from app.database import AsyncSessionLocal as _default_session_local
from app.domains.mental_health.services.insights_service import InsightsService
from app.services.retention_service import compute_retention_cohorts

logger = logging.getLogger(__name__)


def _get_session_factory():
    pkg = sys.modules.get("app.core.scheduler")
    if pkg is not None and hasattr(pkg, "AsyncSessionLocal"):
        return pkg.AsyncSessionLocal
    return _default_session_local


def _parse_bool_env(name: str, default: bool = True) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "y", "on"}


def _parse_day_n_values(raw: str | None) -> list[int]:
    if not raw:
        return [1, 7, 30]
    values: list[int] = []
    for item in raw.split(","):
        item = item.strip()
        if not item:
            continue
        try:
            value = int(item)
        except ValueError:
            continue
        if value >= 0:
            values.append(value)
    normalized = sorted(set(values))
    return normalized or [1, 7, 30]


async def generate_weekly_ia_report() -> None:
    """Scheduled job to generate weekly IA insights report."""
    logger.info("Scheduler: Running weekly IA report generation...")
    session_factory = _get_session_factory()
    async with session_factory() as db:
        try:
            insights_service = InsightsService(db)
            report = await insights_service.generate_weekly_report(
                period_start=None,
                period_end=None,
                use_llm=True,
            )
            logger.info(
                f"Scheduler: Successfully generated weekly IA report {report.id}. "
                f"Assessments: {report.assessment_count}, High risk: {report.high_risk_count}"
            )
        except Exception as e:
            logger.error(f"Scheduler: Error during IA report generation: {e}", exc_info=True)


async def compute_retention_cohort_metrics() -> None:
    """Scheduled job to materialize retention cohort points."""
    logger.info("Scheduler: Running retention cohort materialization job...")
    session_factory = _get_session_factory()
    async with session_factory() as db:
        try:
            cohort_days = int(os.getenv("RETENTION_COHORT_DAYS", "30"))
            day_ns = _parse_day_n_values(os.getenv("RETENTION_DAY_N_VALUES"))
            inserted = await compute_retention_cohorts(
                db,
                cohort_days=cohort_days,
                day_n_values=day_ns,
            )
            await db.commit()
            logger.info(
                "Scheduler: Retention cohorts updated. rows=%s cohort_days=%s day_ns=%s",
                inserted,
                cohort_days,
                day_ns,
            )
        except Exception as e:
            await db.rollback()
            logger.error("Scheduler: Error during retention cohort job: %s", e, exc_info=True)
