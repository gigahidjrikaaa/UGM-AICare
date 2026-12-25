"""Check-in settings, AI memory facts, achievements, and badges profile endpoints."""
from __future__ import annotations

import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import (
    get_current_active_user,
    get_current_active_user_with_normalized_relations,
)
from app.models import User, UserBadge
from app.schemas.ai_memory import AIMemoryFactResponse
from app.schemas.user import (
    CheckinSettingsResponse,
    CheckinSettingsUpdate,
    EarnedBadgeInfo,
    SyncAchievementsResponse,
)
from app.services.achievement_service import sync_user_achievements as sync_achievements_for_user
from app.services.user_normalization import (
    allow_email_checkins as allow_email_checkins_for_user,
    set_checkins_opt_in,
)

logger = logging.getLogger(__name__)
router = APIRouter()


@router.put("/settings/checkins", response_model=CheckinSettingsResponse)
async def update_checkin_settings(
    settings: CheckinSettingsUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user_with_normalized_relations),
) -> CheckinSettingsResponse:
    logger.info("Updating check-in settings for user %s to %s", current_user.id, settings.allow_email_checkins)
    user = current_user

    await set_checkins_opt_in(db, user=user, allow=settings.allow_email_checkins)

    if hasattr(user, "allow_email_checkins"):
        user.allow_email_checkins = settings.allow_email_checkins
    try:
        db.add(user)
        await db.commit()
        await db.refresh(user)
    except Exception as exc:  # pragma: no cover - defensive logging
        await db.rollback()
        logger.error("Failed to update check-in settings for user %s", current_user.id, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update settings",
        ) from exc

    return CheckinSettingsResponse(allow_email_checkins=allow_email_checkins_for_user(user))


@router.get("/ai-memory/facts", response_model=List[AIMemoryFactResponse])
async def list_ai_memory_facts(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
) -> List[AIMemoryFactResponse]:
    """List user AI memory facts for explicit inspection and deletion control."""
    from app.services.ai_memory_facts_service import _decrypt_fact, list_user_facts

    facts = await list_user_facts(db, current_user.id, limit=100)
    return [
        AIMemoryFactResponse(
            id=fact.id,
            fact=_decrypt_fact(fact.fact_encrypted),
            category=fact.category,
            source=fact.source,
            created_at=fact.created_at,
            updated_at=fact.updated_at,
        )
        for fact in facts
    ]


@router.delete(
    "/ai-memory/facts/{fact_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
async def delete_ai_memory_fact(
    fact_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
) -> Response:
    """Forget a single AI memory fact."""
    from app.services.ai_memory_facts_service import delete_user_fact

    deleted = await delete_user_fact(db, current_user.id, fact_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Memory fact not found")

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/sync-achievements", response_model=SyncAchievementsResponse)
async def sync_user_achievements(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
) -> SyncAchievementsResponse:
    logger.info("Running achievement sync for user %s", current_user.id)
    try:
        newly_awarded_badge_info = await sync_achievements_for_user(
            db, current_user, fail_on_config_error=True
        )
        return SyncAchievementsResponse(
            message="Achievements checked successfully.",
            newly_awarded_badges=newly_awarded_badge_info,
        )
    except HTTPException:
        raise
    except Exception as exc:  # pragma: no cover - defensive logging
        logger.error("Unexpected error syncing achievements for user %s", current_user.id, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to sync achievements",
        ) from exc


@router.get("/my-badges", response_model=List[EarnedBadgeInfo])
async def get_my_earned_badges(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
) -> List[EarnedBadgeInfo]:
    logger.info("Fetching earned badges for user %s", current_user.id)
    try:
        result = await db.execute(
            select(UserBadge)
            .filter(UserBadge.user_id == current_user.id)
            .order_by(UserBadge.awarded_at.desc())
        )
        return list(result.scalars().all())
    except Exception as exc:  # pragma: no cover - defensive logging
        logger.error("Error fetching badges for user %s", current_user.id, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not retrieve earned badges.",
        ) from exc
