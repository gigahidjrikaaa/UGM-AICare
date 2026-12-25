"""Lifecycle transitions (launch, pause, resume) for outreach campaigns."""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Optional
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.campaign import Campaign

from .crud import get_campaign

logger = logging.getLogger(__name__)


async def launch_campaign(db: AsyncSession, campaign_id: UUID) -> Optional[Campaign]:
    """Launch a campaign (change status from draft to active)."""
    campaign = await get_campaign(db, campaign_id)
    if not campaign:
        return None

    if campaign.status != "draft":
        logger.warning(f"Cannot launch campaign {campaign_id}: status is {campaign.status}")
        return None

    campaign.status = "active"
    campaign.updated_at = datetime.utcnow()

    await db.commit()
    await db.refresh(campaign)

    logger.info(f"Launched campaign: {campaign.id} - {campaign.name}")
    return campaign


async def pause_campaign(db: AsyncSession, campaign_id: UUID) -> Optional[Campaign]:
    """Pause an active campaign."""
    campaign = await get_campaign(db, campaign_id)
    if not campaign:
        return None

    if campaign.status != "active":
        logger.warning(f"Cannot pause campaign {campaign_id}: status is {campaign.status}")
        return None

    campaign.status = "paused"
    campaign.updated_at = datetime.utcnow()

    await db.commit()
    await db.refresh(campaign)

    logger.info(f"Paused campaign: {campaign.id} - {campaign.name}")
    return campaign


async def resume_campaign(db: AsyncSession, campaign_id: UUID) -> Optional[Campaign]:
    """Resume a paused campaign."""
    campaign = await get_campaign(db, campaign_id)
    if not campaign:
        return None

    if campaign.status != "paused":
        logger.warning(f"Cannot resume campaign {campaign_id}: status is {campaign.status}")
        return None

    campaign.status = "active"
    campaign.updated_at = datetime.utcnow()

    await db.commit()
    await db.refresh(campaign)

    logger.info(f"Resumed campaign: {campaign.id} - {campaign.name}")
    return campaign
