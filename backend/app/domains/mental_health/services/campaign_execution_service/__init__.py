"""Campaign execution service for automated message delivery via TCA."""

from __future__ import annotations

from .delivery import send_campaign_message
from .executor import execute_campaign, record_user_engagement
from .targeting import get_campaign_targets_preview, get_target_audience


class CampaignExecutionService:
    """Handles campaign execution: audience targeting and message delivery."""

    execute_campaign = staticmethod(execute_campaign)
    _get_target_audience = staticmethod(get_target_audience)
    _send_campaign_message = staticmethod(send_campaign_message)
    get_campaign_targets_preview = staticmethod(get_campaign_targets_preview)
    record_user_engagement = staticmethod(record_user_engagement)


__all__ = ["CampaignExecutionService"]
