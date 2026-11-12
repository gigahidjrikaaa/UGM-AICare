from __future__ import annotations

from datetime import datetime
from typing import List, Optional, Dict, Union

from pydantic import BaseModel, Field

# PlanStep and ResourceCard are canonically defined in the mental-health
# domain schema (single source of truth for both the TCA generation
# contract and the persisted InterventionPlanData records).
from app.domains.mental_health.schemas.intervention_plans import PlanStep, ResourceCard  # noqa: F401


class TCAInterveneRequest(BaseModel):
    session_id: str = Field(..., min_length=1)
    intent: str = Field(..., min_length=1)
    user_hash: str = Field(..., min_length=1, description="Anonymized user identifier")
    options: Optional[Dict[str, Union[int, str, float]]] = None
    consent_followup: Optional[bool] = None


class TCAInterveneResponse(BaseModel):
    plan_steps: list[PlanStep]
    resource_cards: list[ResourceCard]
    next_check_in: Optional[datetime] = None


# Backward compatibility aliases (TCA→TCA rename was incomplete)
TCAInterveneRequest = TCAInterveneRequest
"""Alias for TCAInterveneRequest. Therapeutic Coach Agent (TCA) was renamed to Therapeutic Coach Agent (TCA)."""

TCAInterveneResponse = TCAInterveneResponse
"""Alias for TCAInterveneResponse. Therapeutic Coach Agent (TCA) was renamed to Therapeutic Coach Agent (TCA)."""


class TCAFollowUpRequest(BaseModel):
    session_id: str
    last_plan_id: str
    check_in: dict[str, int | str]


class TCAFollowUpResponse(BaseModel):
    acknowledged: bool = True
    next_check_in: Optional[datetime] = None
