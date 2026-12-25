"""Proactive user check-in, trigger scan, and self-report scheduled jobs."""
from __future__ import annotations

import asyncio
import logging
import os
import sys
from datetime import date, datetime, timedelta
from typing import Dict, List

from dotenv import find_dotenv, load_dotenv
from sqlalchemy import func, select
from sqlalchemy.orm import joinedload

from app.database import AsyncSessionLocal as _default_session_local
from app.domains.mental_health.models.assessments import UserScreeningProfile
from app.domains.mental_health.services.proactive_checkins import (
    build_checkin_message,
    proactive_checkins_require_review,
    queue_checkin_execution,
)
from app.models import User, UserPreferences, UserProfile
from app.services.user_normalization import current_risk_level as current_risk_level_for_user
from app.services.user_normalization import display_name as display_name_for_user
from app.utils.email_utils import send_email

load_dotenv(find_dotenv())
logger = logging.getLogger(__name__)

RISK_INACTIVITY_THRESHOLDS: Dict[str, int] = {
    "critical": 1,
    "severe": 1,
    "moderate": 2,
    "mild": 3,
    "none": 5,
}

MIN_HOURS_BETWEEN_CHECKINS = 48


def _get_session_factory():
    pkg = sys.modules.get("app.core.scheduler")
    if pkg is not None and hasattr(pkg, "AsyncSessionLocal"):
        return pkg.AsyncSessionLocal
    return _default_session_local


def get_personalized_message(
    user_name: str,
    risk_level: str,
    primary_concerns: list[str],
    app_url: str,
) -> tuple[str, str]:
    """Build a conservative check-in email message."""
    return build_checkin_message(
        user_name=user_name,
        risk_level=risk_level,
        primary_concerns=primary_concerns or [],
        app_url=app_url,
    )


async def send_proactive_checkins() -> None:
    """Scheduled job to find inactive users and send personalized check-in emails."""
    logger.info("Scheduler: Running proactive check-in job...")
    session_factory = _get_session_factory()
    async with session_factory() as db:
        try:
            app_url = os.getenv("NEXTAUTH_URL", "http://localhost:4000")
            require_review = proactive_checkins_require_review(
                os.getenv("PROACTIVE_CHECKINS_REQUIRE_REVIEW")
            )
            today = date.today()
            now = datetime.now()

            stmt = (
                select(User, UserScreeningProfile)
                .outerjoin(UserScreeningProfile, User.id == UserScreeningProfile.user_id)
                .outerjoin(UserPreferences, User.id == UserPreferences.user_id)
                .outerjoin(UserProfile, User.id == UserProfile.user_id)
                .options(
                    joinedload(User.profile),
                    joinedload(User.preferences),
                    joinedload(User.clinical_record),
                )
                .where(
                    func.coalesce(
                        UserPreferences.allow_email_checkins,
                        User.allow_email_checkins,
                        True,
                    )
                    == True,
                    User.email != None,
                    User.is_active == True,
                )
            )
            result = await db.execute(stmt)
            users_with_profiles = result.all()

            eligible_count = 0
            sent_count = 0

            for user, screening_profile in users_with_profiles:
                risk_level = "none"
                primary_concerns: List[str] = []

                if screening_profile:
                    risk_level = screening_profile.overall_risk or "none"
                    if screening_profile.profile_data:
                        primary_concerns = screening_profile.profile_data.get(
                            "primary_concerns", []
                        )

                if risk_level == "none":
                    risk_level = current_risk_level_for_user(user) or "none"

                threshold_days = RISK_INACTIVITY_THRESHOLDS.get(risk_level, 5)
                threshold_date = today - timedelta(days=threshold_days)

                last_activity = (
                    user.profile.last_activity_date
                    if user.profile
                    else getattr(user, "last_activity_date", None)
                )
                if last_activity is None:
                    if user.created_at:
                        creation_date = (
                            user.created_at.date()
                            if isinstance(user.created_at, datetime)
                            else user.created_at
                        )
                        if creation_date > threshold_date:
                            continue
                    else:
                        continue
                elif last_activity > threshold_date:
                    continue

                if user.last_checkin_sent_at:
                    hours_since_checkin = (
                        now - user.last_checkin_sent_at
                    ).total_seconds() / 3600
                    if hours_since_checkin < MIN_HOURS_BETWEEN_CHECKINS:
                        logger.debug(
                            f"Scheduler: Skipping user {user.id}, check-in sent {hours_since_checkin:.1f}h ago"
                        )
                        continue

                eligible_count += 1
                if not user.email:
                    continue

                user_email = user.email
                user_name = display_name_for_user(user)
                subject, html_body = get_personalized_message(
                    user_name=user_name,
                    primary_concerns=primary_concerns,
                    risk_level=risk_level,
                    app_url=app_url,
                )

                try:
                    if require_review:
                        await queue_checkin_execution(
                            db=db,
                            user=user,
                            screening_profile=screening_profile,
                            now=now,
                            app_url=app_url,
                            risk_level=risk_level,
                            primary_concerns=primary_concerns,
                        )
                        logger.info(
                            f"Scheduler: Check-in queued for user {user.id} "
                            f"(risk={risk_level}, concerns={primary_concerns[:2]})"
                        )
                    else:
                        await asyncio.to_thread(
                            send_email,
                            recipient_email=user_email,
                            subject=subject,
                            html_content=html_body,
                        )
                        logger.info(
                            f"Scheduler: Check-in sent to user {user.id} "
                            f"(risk={risk_level}, concerns={primary_concerns[:2]})"
                        )

                    user.last_checkin_sent_at = now
                    user.checkin_count = (user.checkin_count or 0) + 1
                    sent_count += 1
                    await asyncio.sleep(1)
                except Exception as e:
                    logger.error(f"Scheduler: Failed to send check-in to user {user.id}: {e}")

            await db.commit()
            logger.info(
                f"Scheduler: Proactive check-in job complete. "
                f"Evaluated: {len(users_with_profiles)}, Eligible: {eligible_count}, Sent: {sent_count}"
            )
        except Exception as e:
            logger.error(f"Scheduler: Error during check-in job: {e}", exc_info=True)
            await db.rollback()


async def run_proactive_trigger_scan_job() -> None:
    """Scheduled job: no-activity nudge + quests-ready ping (consent-gated)."""
    from app.core.settings import settings

    if not settings.proactive_triggers_enabled:
        logger.debug("Proactive trigger scan disabled (PROACTIVE_TRIGGERS_ENABLED=false)")
        return

    logger.info("Scheduler: Running proactive trigger scan job...")
    session_factory = _get_session_factory()
    async with session_factory() as db:
        try:
            from app.services.proactive_triggers_service import run_proactive_trigger_scan

            summary = await run_proactive_trigger_scan(db)
            logger.info("Scheduler: Proactive trigger scan complete: %s", summary)
        except Exception as e:
            logger.error(f"Scheduler: Error during proactive trigger scan: {e}", exc_info=True)
            await db.rollback()


async def send_weekly_self_report_checkins() -> None:
    """Prompt consenting users to complete the weekly PHQ-2/GAD-2 check-in."""
    from app.core.settings import settings

    if not settings.jitai_enabled:
        return

    from app.services.self_report_checkin_service import run_weekly_self_report_checkins

    session_factory = _get_session_factory()
    try:
        async with session_factory() as db:
            result = await run_weekly_self_report_checkins(db)
        logger.info("Scheduler: weekly self-report check-ins complete: %s", result)
    except Exception as exc:
        logger.error("Scheduler: weekly self-report check-ins failed: %s", exc, exc_info=True)


async def trigger_immediate_checkin(user_id: int, reason: str = "manual") -> bool:
    """Trigger an immediate check-in for a specific user."""
    logger.info(f"Scheduler: Triggering immediate check-in for user {user_id} (reason: {reason})")
    session_factory = _get_session_factory()
    async with session_factory() as db:
        try:
            app_url = os.getenv("NEXTAUTH_URL", "http://localhost:4000")
            stmt = (
                select(User, UserScreeningProfile)
                .outerjoin(UserScreeningProfile, User.id == UserScreeningProfile.user_id)
                .where(User.id == user_id)
            )
            result = await db.execute(stmt)
            row = result.first()

            if not row:
                logger.error(f"Scheduler: User {user_id} not found")
                return False

            user, profile = row
            if not user.email:
                logger.error(f"Scheduler: User {user_id} has no email")
                return False

            user_email = user.email
            risk_level = profile.overall_risk if profile else "none"
            primary_concerns: List[str] = []
            if profile and profile.profile_data:
                primary_concerns = profile.profile_data.get("primary_concerns", [])

            user_name = user.name or user.preferred_name or "Teman UGM"
            subject, html_body = get_personalized_message(
                user_name=user_name,
                primary_concerns=primary_concerns,
                risk_level=risk_level,
                app_url=app_url,
            )

            await asyncio.to_thread(
                send_email,
                recipient_email=user_email,
                subject=subject,
                html_content=html_body,
            )

            user.last_checkin_sent_at = datetime.now()
            user.checkin_count = (user.checkin_count or 0) + 1
            await db.commit()

            logger.info(f"Scheduler: Immediate check-in sent to user {user_id}")
            return True
        except Exception as e:
            logger.error(f"Scheduler: Failed to send immediate check-in: {e}", exc_info=True)
            await db.rollback()
            return False
