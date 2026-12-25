"""Campaign execution orchestration and engagement recording."""

from __future__ import annotations

import logging
from datetime import date, datetime
from time import time
from typing import Any, Dict
from uuid import UUID

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.services.campaign_service import CampaignService
from app.models.campaign import CampaignMetrics, SCACampaignExecution

logger = logging.getLogger(__name__)


async def execute_campaign(
    db: AsyncSession,
    campaign_id: UUID,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Execute a campaign by targeting audience and sending messages."""
    import app.domains.mental_health.services.campaign_execution_service as _pkg

    start_time = time()

    campaign = await CampaignService.get_campaign(db, campaign_id)
    if not campaign:
        logger.error(f"Campaign not found: {campaign_id}")
        return {
            "success": False,
            "error": "Campaign not found",
            "targets_count": 0,
            "messages_sent": 0,
            "execution_time_seconds": 0.0,
        }

    if campaign.status != "active":
        logger.warning(f"Cannot execute campaign {campaign_id}: status is {campaign.status}")
        return {
            "success": False,
            "error": f"Campaign is not active (status: {campaign.status})",
            "targets_count": 0,
            "messages_sent": 0,
            "execution_time_seconds": time() - start_time,
        }

    target_users = await _pkg.CampaignExecutionService._get_target_audience(
        db, campaign.target_audience
    )

    targets_count = len(target_users)
    logger.info(f"Campaign {campaign_id}: {targets_count} users targeted")

    if dry_run:
        execution_time = time() - start_time
        return {
            "success": True,
            "dry_run": True,
            "targets_count": targets_count,
            "target_user_ids": [user.id for user in target_users],
            "messages_sent": 0,
            "execution_time_seconds": execution_time,
        }

    messages_sent = 0
    messages_failed = 0
    users_targeted = set()

    for user in target_users:
        try:
            success = await _pkg.CampaignExecutionService._send_campaign_message(
                db, campaign, user
            )
            if success:
                messages_sent += 1
                users_targeted.add(user.id)
            else:
                messages_failed += 1
        except Exception as e:
            logger.error(f"Error sending message to user {user.id}: {e}")
            messages_failed += 1

    if messages_sent > 0:
        await CampaignService.record_campaign_execution(
            db=db,
            campaign_id=campaign_id,
            execution_date=date.today(),
            messages_sent=messages_sent,
            users_targeted=len(users_targeted),
            users_engaged=0,
        )

    execution_time = time() - start_time

    execution_record = SCACampaignExecution(
        campaign_id=campaign_id,
        executed_at=datetime.utcnow(),
        executed_by=None,
        campaign_name=campaign.name,
        message_content=campaign.message_template,
        total_targeted=targets_count,
        messages_sent=messages_sent,
        messages_failed=messages_failed,
        execution_time_seconds=execution_time,
        dry_run=False,
        targeted_user_ids=[user.id for user in target_users],
        error_message=None if messages_failed == 0 else f"{messages_failed} messages failed",
    )
    db.add(execution_record)
    await db.commit()

    logger.info(
        f"Campaign {campaign_id} executed: "
        f"{messages_sent} sent, {messages_failed} failed"
    )

    return {
        "success": True,
        "dry_run": False,
        "targets_count": targets_count,
        "messages_sent": messages_sent,
        "messages_failed": messages_failed,
        "users_targeted": len(users_targeted),
        "execution_time_seconds": execution_time,
    }


async def record_user_engagement(
    db: AsyncSession,
    campaign_id: UUID,
    user_id: int,
    engaged: bool = True,
) -> None:
    """Record user engagement with campaign message."""
    if not engaged:
        return

    result = await db.execute(
        select(CampaignMetrics).where(
            and_(
                CampaignMetrics.campaign_id == campaign_id,
                CampaignMetrics.execution_date == date.today(),
            )
        )
    )
    metrics = result.scalar_one_or_none()

    if metrics:
        metrics.users_engaged += 1

        if metrics.users_targeted > 0:
            metrics.success_rate = metrics.users_engaged / metrics.users_targeted

        await db.commit()
        logger.info(f"Recorded engagement for campaign {campaign_id}, user {user_id}")
    else:
        logger.warning(f"No metrics found for campaign {campaign_id} on {date.today()}")
