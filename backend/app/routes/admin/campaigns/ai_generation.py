"""AI-powered campaign generation endpoints."""
from __future__ import annotations

from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.services.ai_campaign_generator import AICampaignGenerator
from app.models.user import User

router = APIRouter()


@router.post("/generate-with-ai", response_model=dict, status_code=status.HTTP_200_OK)
async def generate_campaign_with_ai(
    campaign_name: str = Query(..., description="Campaign name/title"),
    campaign_description: str = Query(..., description="Campaign purpose and goals"),
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> dict:
    """Generate complete campaign configuration using AI."""
    generator = AICampaignGenerator()
    config = await generator.generate_campaign_config(
        campaign_name=campaign_name,
        campaign_description=campaign_description,
    )

    return {
        "campaign_name": campaign_name,
        "campaign_description": campaign_description,
        "generated_config": config,
        "message": "✨ AI-generated campaign configuration ready! Review and create campaign.",
    }


@router.post("/generate-from-insights", response_model=dict, status_code=status.HTTP_200_OK)
async def generate_campaign_from_insights(
    insights_summary: str = Query(..., description="IA summary from dashboard"),
    trending_topics: Optional[str] = Query(None, description="Comma-separated trending topics"),
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> dict:
    """Generate campaign configuration based on Insight Agent analysis."""
    campaign_name = f"Insights-Driven Campaign - {date.today().strftime('%Y-%m-%d')}"

    description_parts = [f"Based on Insight Agent analysis: {insights_summary}"]
    if trending_topics:
        topics_list = trending_topics.split(",")
        description_parts.append(f"Key concerns: {', '.join(topics_list)}")
    description_parts.append("Create a supportive campaign to address these identified issues.")

    campaign_description = " ".join(description_parts)

    generator = AICampaignGenerator()
    config = await generator.generate_campaign_config(
        campaign_name=campaign_name,
        campaign_description=campaign_description,
    )

    return {
        "campaign_name": campaign_name,
        "campaign_description": campaign_description,
        "insights_summary": insights_summary,
        "trending_topics": trending_topics,
        "generated_config": config,
        "message": "✨ Campaign generated from Insight Agent analysis! Review and create.",
    }
