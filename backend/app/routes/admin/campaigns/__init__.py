"""Campaign management API endpoints for Phase 5."""
from __future__ import annotations

from fastapi import APIRouter, status

from app.schemas.admin.campaigns import CampaignListResponse, CampaignResponse

from .ai_generation import (
    generate_campaign_from_insights,
    generate_campaign_with_ai,
    router as ai_generation_router,
)
from .crud import (
    create_campaign,
    delete_campaign,
    get_campaign,
    get_campaigns_summary,
    launch_campaign,
    list_campaigns,
    pause_campaign,
    resume_campaign,
    router as crud_router,
    update_campaign,
)
from .execution import (
    create_campaign_trigger,
    delete_campaign_trigger,
    execute_campaign,
    get_campaign_execution_history,
    get_campaign_metrics,
    get_campaign_triggers,
    preview_target_audience,
    record_user_engagement,
    router as execution_router,
)

router = APIRouter(prefix="/campaigns", tags=["Admin - Campaigns"])
router.post("", response_model=CampaignResponse, status_code=status.HTTP_201_CREATED)(
    create_campaign
)
router.get("", response_model=CampaignListResponse)(list_campaigns)
router.include_router(crud_router)
router.include_router(execution_router)
router.include_router(ai_generation_router)

__all__ = [
    "router",
    "create_campaign",
    "list_campaigns",
    "get_campaigns_summary",
    "get_campaign",
    "update_campaign",
    "delete_campaign",
    "launch_campaign",
    "pause_campaign",
    "resume_campaign",
    "execute_campaign",
    "preview_target_audience",
    "record_user_engagement",
    "get_campaign_metrics",
    "get_campaign_execution_history",
    "create_campaign_trigger",
    "get_campaign_triggers",
    "delete_campaign_trigger",
    "generate_campaign_with_ai",
    "generate_campaign_from_insights",
]
