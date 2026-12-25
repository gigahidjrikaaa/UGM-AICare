"""CRUD operations for outreach campaigns."""

from __future__ import annotations

import logging
from datetime import datetime
from typing import List, Optional
from uuid import UUID

from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.campaign import Campaign

logger = logging.getLogger(__name__)


async def create_campaign(
    db: AsyncSession,
    name: str,
    message_template: str,
    created_by: Optional[int] = None,
    description: Optional[str] = None,
    trigger_rules: Optional[dict] = None,
    target_audience: Optional[dict] = None,
    status: str = "draft",
    priority: str = "medium",
) -> Campaign:
    """Create a new campaign."""
    campaign = Campaign(
        name=name,
        description=description,
        message_template=message_template,
        trigger_rules=trigger_rules,
        target_audience=target_audience,
        status=status,
        priority=priority,
        created_by=created_by,
    )

    db.add(campaign)
    await db.commit()
    await db.refresh(campaign)

    logger.info(f"Created campaign: {campaign.id} - {campaign.name}")
    return campaign


async def get_campaign(db: AsyncSession, campaign_id: UUID) -> Optional[Campaign]:
    """Get campaign by ID."""
    result = await db.execute(select(Campaign).where(Campaign.id == campaign_id))
    return result.scalar_one_or_none()


async def list_campaigns(
    db: AsyncSession,
    skip: int = 0,
    limit: int = 20,
    status: Optional[str] = None,
    priority: Optional[str] = None,
) -> tuple[List[Campaign], int]:
    """List campaigns with filtering and pagination."""
    query = select(Campaign)

    if status:
        query = query.where(Campaign.status == status)
    if priority:
        query = query.where(Campaign.priority == priority)

    count_query = select(func.count()).select_from(Campaign)
    if status:
        count_query = count_query.where(Campaign.status == status)
    if priority:
        count_query = count_query.where(Campaign.priority == priority)

    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    query = query.order_by(desc(Campaign.created_at)).offset(skip).limit(limit)
    result = await db.execute(query)
    campaigns = list(result.scalars().all())

    return campaigns, total


async def update_campaign(
    db: AsyncSession,
    campaign_id: UUID,
    name: Optional[str] = None,
    description: Optional[str] = None,
    message_template: Optional[str] = None,
    trigger_rules: Optional[dict] = None,
    target_audience: Optional[dict] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
) -> Optional[Campaign]:
    """Update campaign fields."""
    campaign = await get_campaign(db, campaign_id)
    if not campaign:
        return None

    if name is not None:
        campaign.name = name
    if description is not None:
        campaign.description = description
    if message_template is not None:
        campaign.message_template = message_template
    if trigger_rules is not None:
        campaign.trigger_rules = trigger_rules
    if target_audience is not None:
        campaign.target_audience = target_audience
    if status is not None:
        campaign.status = status
    if priority is not None:
        campaign.priority = priority

    campaign.updated_at = datetime.utcnow()

    await db.commit()
    await db.refresh(campaign)

    logger.info(f"Updated campaign: {campaign.id} - {campaign.name}")
    return campaign


async def delete_campaign(db: AsyncSession, campaign_id: UUID) -> bool:
    """Delete (soft delete - mark as completed) a campaign."""
    campaign = await get_campaign(db, campaign_id)
    if not campaign:
        return False

    campaign.status = "completed"
    campaign.updated_at = datetime.utcnow()

    await db.commit()

    logger.info(f"Deleted (soft) campaign: {campaign.id} - {campaign.name}")
    return True
