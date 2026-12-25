"""Audience targeting and target-preview helpers for campaign execution."""

from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.models import Case
from app.models.user import User

logger = logging.getLogger(__name__)


async def get_target_audience(
    db: AsyncSession,
    target_criteria: Optional[Dict[str, Any]],
) -> List[User]:
    """Get list of users matching target criteria."""
    if not target_criteria:
        logger.warning("No target criteria specified, targeting ALL users")
        result = await db.execute(select(User).where(User.is_active == True))  # noqa: E712
        return list(result.scalars().all())

    query = select(User).where(User.is_active == True)  # noqa: E712

    segment = target_criteria.get("segment")
    if segment:
        pass

    risk_level = target_criteria.get("risk_level")
    if risk_level:
        subquery = (
            select(Case.user_id)
            .where(
                and_(
                    Case.status.in_(["open", "in_progress"]),
                    Case.severity == risk_level,
                )
            )
            .scalar_subquery()
        )
        query = query.where(User.id.in_(subquery))

    has_open_case = target_criteria.get("has_open_case")
    if has_open_case is not None:
        subquery = (
            select(Case.user_id)
            .where(Case.status.in_(["open", "in_progress"]))
            .distinct()
            .scalar_subquery()
        )
        if has_open_case:
            query = query.where(User.id.in_(subquery))
        else:
            query = query.where(User.id.not_in(subquery))

    exclude_recent_contact = target_criteria.get("exclude_recent_contact")
    if exclude_recent_contact:
        pass

    result = await db.execute(query)
    users = list(result.scalars().all())

    logger.info(f"Target audience: {len(users)} users")
    return users


async def get_campaign_targets_preview(
    db: AsyncSession,
    target_criteria: Optional[Dict[str, Any]],
    limit: int = 50,
) -> Dict[str, Any]:
    """Preview target audience without executing campaign."""
    users = await get_target_audience(db, target_criteria)

    total_count = len(users)
    preview_users = users[:limit]

    return {
        "total_targets": total_count,
        "preview_limit": limit,
        "preview": [
            {
                "id": user.id,
                "name": (
                    user.preferred_name
                    or user.name
                    or (
                        f"{user.first_name} {user.last_name}".strip()
                        if user.first_name or user.last_name
                        else None
                    )
                    or (user.email or "").split("@")[0]
                ),
                "email": user.email or "",
            }
            for user in preview_users
        ],
    }
