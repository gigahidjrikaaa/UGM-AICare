"""CRUD and search endpoints for journal entries and tags."""
from __future__ import annotations

import logging
from datetime import date, datetime
from typing import cast as typing_cast

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_async_db
from app.dependencies import get_current_active_user
from app.domains.mental_health.models import JournalEntry, JournalTag
from app.domains.mental_health.schemas.journal import (
    JournalEntryCreate,
    JournalEntryFilter,
    JournalEntryResponse,
)
from app.domains.mental_health.services.personal_context import (
    invalidate_user_personal_context,
)
from app.models import User
from app.services.achievement_service import trigger_achievement_check

from .helpers import _normalize_tags, analyze_journal_entry_for_insights

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/", response_model=JournalEntryResponse, status_code=status.HTTP_201_CREATED)
async def create_or_update_journal_entry(
    entry_data: JournalEntryCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
):
    """Create or update a journal entry for the authenticated user/date."""
    result = await db.execute(
        select(JournalEntry).where(
            JournalEntry.user_id == current_user.id,
            JournalEntry.entry_date == entry_data.entry_date,
        )
    )
    existing_entry = result.scalar_one_or_none()
    normalized_tags = _normalize_tags(entry_data.tags)

    from app.core.redaction import sanitize_text

    safe_content, _redaction_counts = sanitize_text(entry_data.content or "")
    word_count = len(safe_content.split())

    saved_entry: JournalEntry
    try:
        if existing_entry:
            existing_entry.content = safe_content
            existing_entry.prompt_id = entry_data.prompt_id
            existing_entry.mood = entry_data.mood
            existing_entry.valence = entry_data.valence
            existing_entry.arousal = entry_data.arousal
            existing_entry.inferred_dominance = None
            existing_entry.word_count = word_count
            existing_entry.updated_at = datetime.now()
            db.add(existing_entry)

            await db.execute(
                delete(JournalTag).where(JournalTag.journal_entry_id == existing_entry.id)
            )
            for tag_name in normalized_tags:
                db.add(JournalTag(journal_entry_id=existing_entry.id, tag_name=tag_name))

            saved_entry = existing_entry
        else:
            saved_entry = JournalEntry(
                user_id=current_user.id,
                entry_date=entry_data.entry_date,
                content=safe_content,
                prompt_id=entry_data.prompt_id,
                mood=entry_data.mood,
                valence=entry_data.valence,
                arousal=entry_data.arousal,
                inferred_dominance=None,
                word_count=word_count,
            )
            db.add(saved_entry)
            await db.flush()

            for tag_name in normalized_tags:
                db.add(JournalTag(journal_entry_id=saved_entry.id, tag_name=tag_name))

        await db.commit()
        await db.refresh(saved_entry)
    except Exception as exc:
        await db.rollback()
        logger.error("Failed saving journal entry for user %s: %s", current_user.id, exc)
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Entry for this date might already exist or another error occurred.",
        ) from exc

    await invalidate_user_personal_context(current_user.id)

    from app.core.cache import get_cache_service

    cache = get_cache_service()
    await cache.delete_pattern(f"cache:journals:{current_user.id}:*")
    await cache.delete_pattern(f"cache:journal_highlights:{current_user.id}:*")

    try:
        await trigger_achievement_check(
            db,
            current_user,
            action="journal_saved",
            fail_on_config_error=False,
        )
    except Exception as exc:  # pragma: no cover - best effort
        logger.warning(
            "Badge auto-sync failed after journal save for user %s: %s",
            current_user.id,
            exc,
        )

    background_tasks.add_task(
        analyze_journal_entry_for_insights,
        user_id=typing_cast(int, saved_entry.user_id),
        journal_entry_id=typing_cast(int, saved_entry.id),
        journal_content=typing_cast(str, saved_entry.content),
        valence=saved_entry.valence,
        arousal=saved_entry.arousal,
    )

    stmt = (
        select(JournalEntry)
        .options(
            selectinload(JournalEntry.reflection_points),
            selectinload(JournalEntry.tags),
            selectinload(JournalEntry.prompt),
        )
        .where(JournalEntry.id == saved_entry.id)
    )
    response_entry = (await db.execute(stmt)).scalar_one_or_none()
    if response_entry is None:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Saved entry not found")
    return response_entry


@router.get("/", response_model=list[JournalEntryResponse])
async def get_all_journal_entries(
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
):
    """Retrieve all journal entries for the current user with pagination."""
    stmt = (
        select(JournalEntry)
        .options(
            selectinload(JournalEntry.reflection_points),
            selectinload(JournalEntry.tags),
            selectinload(JournalEntry.prompt),
        )
        .where(JournalEntry.user_id == current_user.id)
        .order_by(JournalEntry.entry_date.desc())
        .offset(skip)
        .limit(limit)
    )
    return (await db.execute(stmt)).scalars().all()


@router.get("/{entry_date}", response_model=JournalEntryResponse)
async def get_journal_entry_by_date(
    entry_date: date,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
):
    """Retrieve a journal entry by date for the authenticated user."""
    stmt = (
        select(JournalEntry)
        .options(
            selectinload(JournalEntry.reflection_points),
            selectinload(JournalEntry.tags),
            selectinload(JournalEntry.prompt),
        )
        .where(
            JournalEntry.user_id == current_user.id,
            JournalEntry.entry_date == entry_date,
        )
    )
    entry = (await db.execute(stmt)).scalar_one_or_none()
    if entry is None:
        logger.error("Journal entry not found for user %s on %s", current_user.id, entry_date)
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Journal entry not found for this date.",
        )
    return entry


@router.post("/search", response_model=list[JournalEntryResponse])
async def search_journal_entries(
    filter_params: JournalEntryFilter,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
):
    """Search and filter journal entries using legacy mood and PAD dimensions."""
    stmt = (
        select(JournalEntry)
        .options(
            selectinload(JournalEntry.reflection_points),
            selectinload(JournalEntry.tags),
            selectinload(JournalEntry.prompt),
        )
        .where(JournalEntry.user_id == current_user.id)
    )

    if filter_params.search_query:
        stmt = stmt.where(JournalEntry.content.ilike(f"%{filter_params.search_query}%"))
    if filter_params.mood_min is not None:
        stmt = stmt.where(JournalEntry.mood >= filter_params.mood_min)
    if filter_params.mood_max is not None:
        stmt = stmt.where(JournalEntry.mood <= filter_params.mood_max)
    if filter_params.valence_min is not None:
        stmt = stmt.where(JournalEntry.valence >= filter_params.valence_min)
    if filter_params.valence_max is not None:
        stmt = stmt.where(JournalEntry.valence <= filter_params.valence_max)
    if filter_params.arousal_min is not None:
        stmt = stmt.where(JournalEntry.arousal >= filter_params.arousal_min)
    if filter_params.arousal_max is not None:
        stmt = stmt.where(JournalEntry.arousal <= filter_params.arousal_max)
    if filter_params.inferred_dominance_min is not None:
        stmt = stmt.where(JournalEntry.inferred_dominance >= filter_params.inferred_dominance_min)
    if filter_params.inferred_dominance_max is not None:
        stmt = stmt.where(JournalEntry.inferred_dominance <= filter_params.inferred_dominance_max)
    if filter_params.date_from:
        stmt = stmt.where(JournalEntry.entry_date >= filter_params.date_from)
    if filter_params.date_to:
        stmt = stmt.where(JournalEntry.entry_date <= filter_params.date_to)

    if filter_params.tags:
        for tag in filter_params.tags:
            subquery = (
                select(JournalTag.journal_entry_id)
                .where(JournalTag.tag_name == tag)
                .scalar_subquery()
            )
            stmt = stmt.where(JournalEntry.id.in_(subquery))

    stmt = stmt.order_by(JournalEntry.entry_date.desc()).offset(filter_params.skip).limit(filter_params.limit)
    return (await db.execute(stmt)).scalars().all()


@router.get("/tags/all", response_model=list[str])
async def get_all_user_tags(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get all tags used by the current user."""
    result = await db.execute(
        select(JournalTag.tag_name)
        .join(JournalEntry, JournalEntry.id == JournalTag.journal_entry_id)
        .where(JournalEntry.user_id == current_user.id)
        .distinct()
    )
    return sorted(row[0] for row in result.all())


@router.delete("/{entry_date_str}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_journal_entry(
    entry_date_str: str,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
):
    """Delete the authenticated user's journal entry for a date (GDPR erasure)."""
    try:
        entry_date = date.fromisoformat(entry_date_str)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="entry_date must be YYYY-MM-DD",
        )

    result = await db.execute(
        select(JournalEntry).where(
            JournalEntry.user_id == current_user.id,
            JournalEntry.entry_date == entry_date,
        )
    )
    entry = result.scalar_one_or_none()
    if entry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found"
        )

    await db.execute(delete(JournalTag).where(JournalTag.journal_entry_id == entry.id))
    await db.delete(entry)
    await db.commit()
    logger.info("Journal entry deleted: user_id=%s, entry_date=%s", current_user.id, entry_date)
    return None
