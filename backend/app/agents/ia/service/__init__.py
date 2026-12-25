"""Insights Agent service package."""
from __future__ import annotations

from app.agents.ia.dp import build_engine
from app.agents.ia.dp_accountant import DPBudgetAccountant
from app.agents.ia.queries import ALLOWED_QUERIES
from app.core.settings import settings

from .agent_service import InsightsAgentService, get_insights_agent_service

__all__ = [
    "ALLOWED_QUERIES",
    "DPBudgetAccountant",
    "InsightsAgentService",
    "build_engine",
    "get_insights_agent_service",
    "settings",
]
