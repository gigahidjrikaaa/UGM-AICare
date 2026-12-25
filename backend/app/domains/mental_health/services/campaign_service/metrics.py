"""Campaign metrics recording and summary statistics."""

from __future__ import annotations

import logging
from datetime import date, datetime
from typing import Dict, List, Optional
from uuid import UUID

from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.campaign import Campaign, CampaignMetrics

from .crud import get_campaign

logger = logging.getLogger(__name__)


async def get_campaign_metrics(
    db: AsyncSession,
    campaign_id: UUID,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
) -> List[CampaignMetrics]:
    """Get campaign metrics for a date range."""
    query = select(CampaignMetrics).where(CampaignMetrics.campaign_id == campaign_id)

    if start_date:
        query = query.where(CampaignMetrics.execution_date >= start_date)
    if end_date:
        query = query.where(CampaignMetrics.execution_date <= end_date)

    query = query.order_by(desc(CampaignMetrics.execution_date))

    result = await db.execute(query)
    return list(result.scalars().all())


async def record_campaign_execution(
    db: AsyncSession,
    campaign_id: UUID,
    execution_date: date,
    messages_sent: int = 0,
    users_targeted: int = 0,
    users_engaged: int = 0,
) -> CampaignMetrics:
    """Record campaign execution metrics for a specific date."""
    result = await db.execute(
        select(CampaignMetrics).where(
            CampaignMetrics.campaign_id == campaign_id,
            CampaignMetrics.execution_date == execution_date,
        )
    )
    metrics = result.scalar_one_or_none()

    if metrics:
        metrics.messages_sent += messages_sent
        metrics.users_targeted += users_targeted
        metrics.users_engaged += users_engaged

        if metrics.users_targeted > 0:
            metrics.success_rate = metrics.users_engaged / metrics.users_targeted
    else:
        metrics = CampaignMetrics(
            campaign_id=campaign_id,
            execution_date=execution_date,
            messages_sent=messages_sent,
            users_targeted=users_targeted,
            users_engaged=users_engaged,
            success_rate=users_engaged / users_targeted if users_targeted > 0 else 0.0,
        )
        db.add(metrics)

    campaign = await get_campaign(db, campaign_id)
    if campaign:
        campaign.last_executed_at = datetime.utcnow()

    await db.commit()
    await db.refresh(metrics)

    logger.info(f"Recorded metrics for campaign {campaign_id} on {execution_date}")
    return metrics


async def get_campaign_summary(db: AsyncSession) -> Dict[str, int]:
    """Get summary statistics for all campaigns."""
    result = await db.execute(
        select(
            Campaign.status,
            func.count(Campaign.id).label("count"),
        ).group_by(Campaign.status)
    )

    rows = result.all()
    status_counts: Dict[str, int] = {row[0]: int(row[1]) for row in rows}

    return {
        "total": sum(status_counts.values()),
        "draft": status_counts.get("draft", 0),
        "active": status_counts.get("active", 0),
        "paused": status_counts.get("paused", 0),
        "completed": status_counts.get("completed", 0),
    }
