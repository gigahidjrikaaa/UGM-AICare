"""Profile overview and user stats endpoints."""
from __future__ import annotations

import logging
from datetime import date, datetime
from typing import cast

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import (
    get_current_active_user,
    get_current_active_user_with_normalized_relations,
)
from app.domains.mental_health.services.user_stats_service import UserStatsService
from app.models import User
from app.schemas.user import (
    ConsentAndPrivacySettings,
    ContactInfo,
    EmergencyContact,
    LocalizationAndAccessibility,
    ProfileHeaderSummary,
    SafetyAndClinicalBasics,
    TherapyAssignment,
    UserProfileOverviewResponse,
    UserProfileOverviewUpdate,
    UserStatsResponse,
)
from app.services.user_normalization import (
    allow_email_checkins as allow_email_checkins_for_user,
    check_in_code as get_check_in_code,
    clinical_snapshot,
    ensure_user_normalized_tables,
)

from .helpers import (
    _build_avatar_url,
    _build_timeline,
    _calculate_age,
    _ensure_check_in_code,
)
from .overview_updates import (
    apply_clinical_updates,
    apply_consent_updates,
    apply_emergency_contact_updates,
    apply_preference_updates,
    apply_profile_updates,
)

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/overview", response_model=UserProfileOverviewResponse)
async def get_profile_overview(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user_with_normalized_relations),
) -> UserProfileOverviewResponse:
    await _ensure_check_in_code(current_user, db)
    user = current_user
    email = user.email

    phone = user.profile.phone if user.profile else None
    alternate_phone = user.profile.alternate_phone if user.profile else None

    emergency_contact = None
    if user.emergency_contacts:
        primary_contact = user.emergency_contacts[0]
        emergency_contact = EmergencyContact(
            name=primary_contact.full_name,
            relationship=primary_contact.relationship_to_user,
            phone=primary_contact.phone,
            email=primary_contact.email,
        )

    first_name = user.profile.first_name if user.profile else None
    last_name = user.profile.last_name if user.profile else None
    full_name = " ".join([part for part in (first_name, last_name) if part]) or user.name
    preferred_name = user.profile.preferred_name if user.profile else None

    pronouns = user.profile.pronouns if user.profile else None
    city = user.profile.city if user.profile else None
    university = user.profile.university if user.profile else None
    major = user.profile.major if user.profile else None
    year_of_study = (
        str(user.profile.year_of_study)
        if (user.profile and user.profile.year_of_study is not None)
        else None
    )
    date_of_birth = user.profile.date_of_birth if user.profile else None
    profile_photo_url = user.profile.profile_photo_url if user.profile else None
    normalized_check_in_code = get_check_in_code(user) or ""

    header = ProfileHeaderSummary(
        user_id=user.id,
        full_name=full_name,
        preferred_name=preferred_name,
        pronouns=pronouns,
        profile_photo_url=profile_photo_url,
        wallet_address=user.wallet_address,
        google_sub=user.google_sub,
        avatar_url=profile_photo_url
        or _build_avatar_url(preferred_name or full_name, normalized_check_in_code or str(user.id)),
        date_of_birth=cast(date, date_of_birth) if date_of_birth else None,
        age=_calculate_age(cast(date, date_of_birth) if date_of_birth else None),
        sentiment_score=(user.profile.sentiment_score if user.profile else user.sentiment_score) or 0.0,
        current_streak=(user.profile.current_streak if user.profile else user.current_streak) or 0,
        longest_streak=(user.profile.longest_streak if user.profile else user.longest_streak) or 0,
        last_activity_date=(
            cast(date, user.profile.last_activity_date)
            if (user.profile and user.profile.last_activity_date)
            else None
        ),
        city=city,
        university=university,
        major=major,
        year_of_study=year_of_study,
        created_at=user.created_at,
        check_in_code=normalized_check_in_code,
    )

    contact = ContactInfo(
        primary_email=email,
        phone=phone,
        alternate_phone=alternate_phone,
        emergency_contact=emergency_contact,
    )

    clinical = clinical_snapshot(user)
    safety = SafetyAndClinicalBasics(
        risk_level=clinical.risk_level,
        clinical_summary=clinical.clinical_summary,
        primary_concerns=clinical.primary_concerns,
        safety_plan_notes=clinical.safety_plan_notes,
    )

    therapy = TherapyAssignment(
        current_therapist_name=(user.clinical_record.external_therapist_name if user.clinical_record else None),
        current_therapist_contact=(user.clinical_record.external_therapist_contact if user.clinical_record else None),
        therapy_modality=(user.clinical_record.therapy_modality if user.clinical_record else None),
        therapy_frequency=(user.clinical_record.therapy_frequency if user.clinical_record else None),
        therapy_notes=(getattr(user.clinical_record, "therapy_notes", None) if user.clinical_record else None),
    )

    consent = ConsentAndPrivacySettings(
        allow_email_checkins=allow_email_checkins_for_user(user),
        consent_data_sharing=user.consent_data_sharing,
        consent_research=user.consent_research,
        consent_emergency_contact=user.consent_emergency_contact,
        consent_marketing=user.consent_marketing,
        consent_ai_memory=getattr(user, "consent_ai_memory", False),
        consent_proactive_chat=getattr(user, "consent_proactive_chat", False),
        consent_peer_support=getattr(user, "consent_peer_support", False),
    )

    localization = LocalizationAndAccessibility(
        preferred_language=(user.preferences.preferred_language if user.preferences else None) or "id",
        preferred_timezone=(user.preferences.preferred_timezone if user.preferences else None) or "Asia/Jakarta",
        accessibility_needs=user.preferences.accessibility_notes if user.preferences else None,
        communication_preferences=user.preferences.communication_preferences if user.preferences else None,
        interface_preferences=user.preferences.interface_preferences if user.preferences else None,
    )

    timeline = await _build_timeline(user.id, db)

    return UserProfileOverviewResponse(
        header=header,
        contact=contact,
        safety=safety,
        therapy=therapy,
        timeline=timeline,
        consent=consent,
        localization=localization,
        aicare_team_notes=(user.clinical_record.aicare_team_notes if user.clinical_record else None),
    )


@router.post("/refresh-stats", response_model=UserStatsResponse)
async def refresh_user_stats(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
) -> UserStatsResponse:
    """Refresh and update user statistics (streaks, sentiment score)."""
    logger.info("Refreshing stats for user %s", current_user.id)
    try:
        stats_service = UserStatsService(db)
        return await stats_service.refresh_user_stats(current_user)
    except Exception as exc:
        logger.error("Failed to refresh stats for user %s: %s", current_user.id, exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to refresh user statistics",
        )


@router.put("/overview", response_model=UserProfileOverviewResponse)
async def update_profile_overview(
    payload: UserProfileOverviewUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user_with_normalized_relations),
) -> UserProfileOverviewResponse:
    data = payload.model_dump(exclude_unset=True)
    if not data:
        return await get_profile_overview(db=db, current_user=current_user)

    user = current_user
    await ensure_user_normalized_tables(db, user)

    try:
        updated = False
        updated |= apply_profile_updates(user, data, db)
        updated |= apply_preference_updates(user, data, db)
        updated |= apply_emergency_contact_updates(user, data, db)
        updated |= apply_consent_updates(user, data, db)
        updated |= apply_clinical_updates(user, data, db)

        if updated:
            user.updated_at = datetime.utcnow()
            db.add(user)
            await db.commit()
            await db.refresh(user)

            from app.core.cache import invalidate_user_cache

            await invalidate_user_cache(user.id)
            logger.info("Invalidated cache for user %s after profile update", user.id)
    except HTTPException:
        raise
    except Exception as exc:  # pragma: no cover - defensive logging
        await db.rollback()
        logger.error("Failed to update profile overview for user %s", user.id, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update profile overview.",
        ) from exc

    return await get_profile_overview(db=db, current_user=user)
