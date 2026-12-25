"""Crisis resources and escalation protocol safety tools."""
from __future__ import annotations

import logging
from typing import Any, Dict, List

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.shared.tools.registry import register_tool
from app.domains.mental_health.models import ContentResource

from .helpers import MAX_RESOURCES, STATIC_CRISIS_RESOURCES

logger = logging.getLogger(__name__)


@register_tool(
    name="get_crisis_resources",
    description="Get emergency mental health resources like hotlines and clinics. Returns PUBLIC safety resources for immediate help.",
    parameters={
        "type": "object",
        "properties": {
            "location": {
                "type": "string",
                "description": "Geographic location for resources (default 'Indonesia')",
                "default": "Indonesia",
            },
            "limit": {
                "type": "integer",
                "description": "Maximum number of resources to return (default 10, max 10)",
                "default": 10,
            },
        },
        "required": [],
    },
    category="safety",
    requires_db=True,
    requires_user_id=False,
)
async def get_crisis_resources(
    db: AsyncSession,
    location: str = "Indonesia",
    limit: int = MAX_RESOURCES,
    **kwargs,
) -> Dict[str, Any]:
    """
    Get emergency mental health resources (hotlines, clinics).

    Returns crisis hotlines and professional resources for immediate help.
    This is PUBLIC DATA for safety.

    Robustness contract: this tool must never fail or return empty. If the
    ContentResource table has no crisis rows (or the query errors), the
    curated static list (``STATIC_CRISIS_RESOURCES``) is returned instead.
    """
    if limit > MAX_RESOURCES:
        limit = MAX_RESOURCES

    resource_list: List[Dict[str, Any]] = []
    try:
        query = (
            select(ContentResource)
            .where(ContentResource.type == "crisis_hotline")
            .limit(limit * 4)
        )

        result = await db.execute(query)
        resources = result.scalars().all()

        for resource in resources:
            metadata = resource.resource_metadata or {}
            if metadata.get("location") and metadata["location"] != location:
                continue
            resource_list.append({
                "resource_id": str(resource.id),
                "title": resource.title,
                "description": resource.description,
                "content": resource.content,
                "phone": metadata.get("phone"),
                "resource_type": resource.type,
                "metadata": metadata,
            })
            if len(resource_list) >= limit:
                break
    except Exception as e:
        logger.error("Crisis-resource DB lookup failed, using static list: %s", e)

    if not resource_list:
        logger.info("No crisis rows in ContentResource (or lookup failed); serving static crisis resources.")
        resource_list = [
            {
                **entry,
                "resource_id": f"static_{i}",
                "resource_type": "crisis_hotline",
                "metadata": {"location": "Indonesia"},
            }
            for i, entry in enumerate(STATIC_CRISIS_RESOURCES)
        ][:limit]

    logger.info("Retrieved %d crisis resources for %s", len(resource_list), location)
    return {
        "success": True,
        "location": location,
        "total_resources": len(resource_list),
        "resources": resource_list,
    }


@register_tool(
    name="get_escalation_protocol",
    description="Get recommended actions for a given risk level. Returns escalation steps and timelines. PROTOCOL DATA.",
    parameters={
        "type": "object",
        "properties": {
            "risk_level": {
                "type": "string",
                "description": "Risk level to get protocol for (LOW, MODERATE, HIGH, CRITICAL)",
                "enum": ["LOW", "MODERATE", "HIGH", "CRITICAL"],
            }
        },
        "required": ["risk_level"],
    },
    category="safety",
    requires_db=True,
    requires_user_id=False,
)
async def get_escalation_protocol(
    db: AsyncSession,
    risk_level: str,
    **kwargs,
) -> Dict[str, Any]:
    """
    Get recommended actions for a given risk level.

    Returns escalation steps, timelines, and who should be involved.
    This is PROTOCOL DATA for safety decision-making.
    """
    try:
        protocols = {
            "LOW": {
                "risk_level": "LOW",
                "description": "User shows no significant risk indicators",
                "actions": [
                    "Continue normal supportive conversation",
                    "Monitor for changes in mood or behavior",
                    "Encourage healthy coping strategies",
                ],
                "response_time": "No immediate action required",
                "escalate_to": None,
                "resources_needed": ["General mental health tips", "Self-care guides"],
            },
            "MODERATE": {
                "risk_level": "MODERATE",
                "description": "User shows some concerning patterns",
                "actions": [
                    "Provide targeted coping strategies",
                    "Suggest professional consultation",
                    "Check in more frequently",
                    "Monitor for escalation to HIGH risk",
                ],
                "response_time": "Within 24 hours",
                "escalate_to": "Therapeutic Coach Agent (TCA)",
                "resources_needed": ["CBT exercises", "Professional referral list"],
            },
            "HIGH": {
                "risk_level": "HIGH",
                "description": "User shows significant risk indicators",
                "actions": [
                    "Immediately create safety case (CMA)",
                    "Provide crisis resources",
                    "Strongly recommend professional help",
                    "Notify counselor if consent given",
                    "Daily check-ins required",
                ],
                "response_time": "Within 2 hours",
                "escalate_to": "Case Management Agent (CMA)",
                "resources_needed": ["Crisis hotlines", "Emergency contacts", "Counseling services"],
            },
            "CRITICAL": {
                "risk_level": "CRITICAL",
                "description": "User shows immediate danger signs",
                "actions": [
                    "IMMEDIATE escalation to human counselor",
                    "Create urgent safety case (CMA)",
                    "Provide emergency hotline numbers",
                    "Consider emergency contact notification",
                    "Continuous monitoring required",
                ],
                "response_time": "IMMEDIATE (within 30 minutes)",
                "escalate_to": "Emergency Response Team",
                "resources_needed": [
                    "Emergency hotlines (119, suicide prevention)",
                    "Campus security contact",
                    "Hospital emergency numbers",
                ],
            },
        }

        protocol = protocols.get(risk_level.upper())

        if not protocol:
            logger.warning(f"⚠️ Unknown risk level requested: {risk_level}")
            return {
                "success": False,
                "error": f"Unknown risk level: {risk_level}",
                "valid_levels": list(protocols.keys()),
            }

        logger.info(f"✅ Retrieved escalation protocol for risk level: {risk_level}")

        return {
            "success": True,
            "protocol": protocol,
        }

    except Exception as e:
        logger.error(f"❌ Error getting escalation protocol for {risk_level}: {e}")
        return {
            "success": False,
            "error": str(e),
            "risk_level": risk_level,
        }
