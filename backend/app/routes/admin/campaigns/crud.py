"""Campaign CRUD and lifecycle endpoints for the admin panel."""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.services.campaign_service import CampaignService
from app.models.user import User
from app.schemas.admin.campaigns import (
    CampaignCreate,
    CampaignListResponse,
    CampaignResponse,
    CampaignSummary,
    CampaignUpdate,
)

router = APIRouter()


async def create_campaign(
    payload: CampaignCreate,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> CampaignResponse:
    """Create a new campaign.

    Creates a campaign in draft status. Use /campaigns/{id}/launch to activate.
    """
    campaign = await CampaignService.create_campaign(
        db=db,
        name=payload.name,
        description=payload.description,
        message_template=payload.message_template,
        trigger_rules=payload.trigger_rules,
        target_audience=payload.target_audience,
        status=payload.status,
        priority=payload.priority,
        created_by=admin_user.id,
    )
    return CampaignResponse.model_validate(campaign)


async def list_campaigns(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=100, description="Maximum records to return"),
    status: Optional[str] = Query(None, description="Filter by status"),
    priority: Optional[str] = Query(None, description="Filter by priority"),
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> CampaignListResponse:
    """List all campaigns with filtering and pagination."""
    campaigns, total = await CampaignService.list_campaigns(
        db=db,
        skip=skip,
        limit=limit,
        status=status,
        priority=priority,
    )
    return CampaignListResponse(
        items=[CampaignResponse.model_validate(c) for c in campaigns],
        total=total,
        skip=skip,
        limit=limit,
    )


@router.get("/summary", response_model=CampaignSummary)
async def get_campaigns_summary(
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> CampaignSummary:
    """Get campaign statistics summary."""
    summary = await CampaignService.get_campaign_summary(db)
    return CampaignSummary(**summary)


@router.get("/{campaign_id}", response_model=CampaignResponse)
async def get_campaign(
    campaign_id: UUID,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> CampaignResponse:
    """Get campaign details by ID."""
    campaign = await CampaignService.get_campaign(db, campaign_id)
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Campaign {campaign_id} not found",
        )
    return CampaignResponse.model_validate(campaign)


@router.put("/{campaign_id}", response_model=CampaignResponse)
async def update_campaign(
    campaign_id: UUID,
    payload: CampaignUpdate,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> CampaignResponse:
    """Update campaign fields."""
    campaign = await CampaignService.update_campaign(
        db=db,
        campaign_id=campaign_id,
        name=payload.name,
        description=payload.description,
        message_template=payload.message_template,
        trigger_rules=payload.trigger_rules,
        target_audience=payload.target_audience,
        status=payload.status,
        priority=payload.priority,
    )
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Campaign {campaign_id} not found",
        )
    return CampaignResponse.model_validate(campaign)


@router.delete("/{campaign_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_campaign(
    campaign_id: UUID,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> None:
    """Delete (soft delete) a campaign."""
    deleted = await CampaignService.delete_campaign(db, campaign_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Campaign {campaign_id} not found",
        )


@router.post("/{campaign_id}/launch", response_model=CampaignResponse)
async def launch_campaign(
    campaign_id: UUID,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> CampaignResponse:
    """Launch a campaign (change status from draft to active)."""
    campaign = await CampaignService.launch_campaign(db, campaign_id)
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot launch campaign {campaign_id} (not found or already launched)",
        )
    return CampaignResponse.model_validate(campaign)


@router.post("/{campaign_id}/pause", response_model=CampaignResponse)
async def pause_campaign(
    campaign_id: UUID,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> CampaignResponse:
    """Pause an active campaign."""
    campaign = await CampaignService.pause_campaign(db, campaign_id)
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot pause campaign {campaign_id} (not found or not active)",
        )
    return CampaignResponse.model_validate(campaign)


@router.post("/{campaign_id}/resume", response_model=CampaignResponse)
async def resume_campaign(
    campaign_id: UUID,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> CampaignResponse:
    """Resume a paused campaign."""
    campaign = await CampaignService.resume_campaign(db, campaign_id)
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot resume campaign {campaign_id} (not found or not paused)",
        )
    return CampaignResponse.model_validate(campaign)
