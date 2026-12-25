"""Campaign execution, metrics, history, and trigger endpoints."""

from datetime import date
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.services.campaign_execution_service import (
    CampaignExecutionService,
)
from app.domains.mental_health.services.campaign_service import CampaignService
from app.domains.mental_health.services.campaign_trigger_evaluator import TriggerEvaluator
from app.models.campaign import SCACampaignExecution
from app.models.user import User
from app.schemas.admin.campaigns import (
    CampaignExecutionHistoryListResponse,
    CampaignExecutionHistoryResponse,
    CampaignExecutionRequest,
    CampaignExecutionResponse,
    CampaignMetricsList,
    CampaignMetricsResponse,
    CampaignTriggerCreate,
    CampaignTriggerResponse,
    TargetAudiencePreviewRequest,
    TargetAudiencePreviewResponse,
    UserEngagementRecord,
)

router = APIRouter()


@router.post("/execute", response_model=CampaignExecutionResponse)
async def execute_campaign(
    payload: CampaignExecutionRequest,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> CampaignExecutionResponse:
    """Execute a campaign: target audience and send messages.

    Set dry_run=true to preview targets without actually sending messages.
    """
    result = await CampaignExecutionService.execute_campaign(
        db=db,
        campaign_id=payload.campaign_id,
        dry_run=payload.dry_run,
    )
    return CampaignExecutionResponse(**result)


@router.post("/preview-targets", response_model=TargetAudiencePreviewResponse)
async def preview_target_audience(
    payload: TargetAudiencePreviewRequest,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> TargetAudiencePreviewResponse:
    """Preview target audience for given criteria without executing campaign."""
    result = await CampaignExecutionService.get_campaign_targets_preview(
        db=db,
        target_criteria=payload.target_criteria,
        limit=payload.limit,
    )
    return TargetAudiencePreviewResponse(**result)


@router.post("/record-engagement", status_code=status.HTTP_204_NO_CONTENT)
async def record_user_engagement(
    payload: UserEngagementRecord,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> None:
    """Record user engagement with campaign message.

    Called when a user replies to a campaign message.
    """
    await CampaignExecutionService.record_user_engagement(
        db=db,
        campaign_id=payload.campaign_id,
        user_id=payload.user_id,
        engaged=payload.engaged,
    )


@router.get("/{campaign_id}/metrics", response_model=CampaignMetricsList)
async def get_campaign_metrics(
    campaign_id: UUID,
    start_date: Optional[date] = Query(None, description="Start date filter"),
    end_date: Optional[date] = Query(None, description="End date filter"),
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> CampaignMetricsList:
    """Get campaign performance metrics for a date range."""
    metrics = await CampaignService.get_campaign_metrics(
        db=db,
        campaign_id=campaign_id,
        start_date=start_date,
        end_date=end_date,
    )

    total_sent = sum(m.messages_sent for m in metrics)
    total_targeted = sum(m.users_targeted for m in metrics)
    total_engaged = sum(m.users_engaged for m in metrics)

    avg_success = None
    if metrics:
        success_rates = [m.success_rate for m in metrics if m.success_rate is not None]
        if success_rates:
            avg_success = sum(success_rates) / len(success_rates)

    return CampaignMetricsList(
        campaign_id=campaign_id,
        metrics=[CampaignMetricsResponse.model_validate(m) for m in metrics],
        total_messages_sent=total_sent,
        total_users_targeted=total_targeted,
        total_users_engaged=total_engaged,
        average_success_rate=avg_success,
    )


@router.get("/{campaign_id}/history", response_model=CampaignExecutionHistoryListResponse)
async def get_campaign_execution_history(
    campaign_id: UUID,
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(50, ge=1, le=100, description="Maximum records to return"),
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> CampaignExecutionHistoryListResponse:
    """Get execution history for a campaign."""
    count_query = select(SCACampaignExecution).where(
        SCACampaignExecution.campaign_id == campaign_id
    )
    result = await db.execute(count_query)
    total = len(result.scalars().all())

    query = (
        select(SCACampaignExecution)
        .where(SCACampaignExecution.campaign_id == campaign_id)
        .order_by(desc(SCACampaignExecution.executed_at))
        .offset(skip)
        .limit(limit)
    )

    result = await db.execute(query)
    executions = result.scalars().all()

    return CampaignExecutionHistoryListResponse(
        items=[CampaignExecutionHistoryResponse.model_validate(e) for e in executions],
        total=total,
        skip=skip,
        limit=limit,
    )


@router.post("/triggers", response_model=CampaignTriggerResponse, status_code=status.HTTP_201_CREATED)
async def create_campaign_trigger(
    payload: CampaignTriggerCreate,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> CampaignTriggerResponse:
    """Create a new campaign trigger condition."""
    trigger = await TriggerEvaluator.create_trigger(
        db=db,
        campaign_id=payload.campaign_id,
        condition_type=payload.condition_type,
        condition_value=payload.condition_value,
        evaluation_frequency=payload.evaluation_frequency,
    )
    return CampaignTriggerResponse.model_validate(trigger)


@router.get("/{campaign_id}/triggers", response_model=list[CampaignTriggerResponse])
async def get_campaign_triggers(
    campaign_id: UUID,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> list[CampaignTriggerResponse]:
    """Get all triggers for a campaign."""
    triggers = await TriggerEvaluator.get_triggers_for_campaign(db, campaign_id)
    return [CampaignTriggerResponse.model_validate(t) for t in triggers]


@router.delete("/triggers/{trigger_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_campaign_trigger(
    trigger_id: UUID,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> None:
    """Delete a campaign trigger."""
    deleted = await TriggerEvaluator.delete_trigger(db, trigger_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trigger {trigger_id} not found",
        )
