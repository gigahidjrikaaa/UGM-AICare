"""Campaign management service for proactive outreach (Phase 5)."""

from __future__ import annotations

from .crud import (
    create_campaign,
    delete_campaign,
    get_campaign,
    list_campaigns,
    update_campaign,
)
from .lifecycle import launch_campaign, pause_campaign, resume_campaign
from .metrics import (
    get_campaign_metrics,
    get_campaign_summary,
    record_campaign_execution,
)


class CampaignService:
    """Service layer for campaign management operations."""

    create_campaign = staticmethod(create_campaign)
    get_campaign = staticmethod(get_campaign)
    list_campaigns = staticmethod(list_campaigns)
    update_campaign = staticmethod(update_campaign)
    delete_campaign = staticmethod(delete_campaign)
    launch_campaign = staticmethod(launch_campaign)
    pause_campaign = staticmethod(pause_campaign)
    resume_campaign = staticmethod(resume_campaign)
    get_campaign_metrics = staticmethod(get_campaign_metrics)
    record_campaign_execution = staticmethod(record_campaign_execution)
    get_campaign_summary = staticmethod(get_campaign_summary)


__all__ = ["CampaignService"]
