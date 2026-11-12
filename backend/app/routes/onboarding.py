"""Onboarding & consent wizard endpoints.

Gives every user a one-time, privacy-first consent moment after first login.
Detection is ledger-based — no schema migration: a user "needs onboarding"
until a UserConsentLedger row with consent_method="onboarding" exists for
them. Completing the wizard appends one ledger row per consent type
(same inline pattern as the profile consent toggles) so the append-only
audit trail records the onboarding event itself.

All wizard toggles default OFF (privacy-first); nothing here is mandatory
except finishing the flow. Every choice can be changed later on the profile
page, whose consent toggles write the same flags through PUT /profile/overview.
"""
from __future__ import annotations

import logging
from datetime import datetime
from typing import Set

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_current_active_user_with_normalized_relations
from app.models import User, UserConsentLedger
from app.schemas.user import (
    OnboardingCompleteRequest,
    OnboardingCompleteResponse,
    OnboardingConsentCurrent,
    OnboardingStatusResponse,
)
from app.services.user_normalization import set_checkins_opt_in

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/onboarding", tags=["onboarding"])

# Staff roles administer the platform; they never see the student wizard.
STAFF_ROLES: Set[str] = {"admin", "counselor", "admin_viewer"}

# The consent flags the wizard owns, mapped to their ledger consent_type.
_ONBOARDING_CONSENT_FIELDS = (
    ("consent_ai_memory", "ai_memory"),
    ("consent_proactive_chat", "proactive_chat"),
    ("consent_peer_support", "peer_support"),
    ("consent_research", "research"),
    ("consent_data_sharing", "data_sharing"),
)


def _current_consents(user: User) -> OnboardingConsentCurrent:
    return OnboardingConsentCurrent(
        consent_ai_memory=bool(user.consent_ai_memory),
        consent_proactive_chat=bool(user.consent_proactive_chat),
        consent_peer_support=bool(user.consent_peer_support),
        consent_research=bool(user.consent_research),
        consent_data_sharing=bool(user.consent_data_sharing),
        allow_email_checkins=bool(user.allow_email_checkins),
    )


@router.get("/status", response_model=OnboardingStatusResponse)
async def get_onboarding_status(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user_with_normalized_relations),
) -> OnboardingStatusResponse:
    """Whether the signed-in user still needs the consent wizard.

    Staff roles never see the wizard; for everyone else the check is a single
    indexed lookup for any ledger row written by the onboarding flow.
    """
    if current_user.role in STAFF_ROLES:
        return OnboardingStatusResponse(needs_onboarding=False, current=_current_consents(current_user))

    result = await db.execute(
        select(UserConsentLedger.id)
        .where(
            UserConsentLedger.user_id == current_user.id,
            UserConsentLedger.consent_method == "onboarding",
        )
        .limit(1)
    )
    already_onboarded = result.scalar_one_or_none() is not None
    return OnboardingStatusResponse(
        needs_onboarding=not already_onboarded,
        current=_current_consents(current_user),
    )


@router.post("/complete", response_model=OnboardingCompleteResponse)
async def complete_onboarding(
    payload: OnboardingCompleteRequest,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user_with_normalized_relations),
) -> OnboardingCompleteResponse:
    """Persist the wizard's consent choices.

    Updates each User flag and appends a UserConsentLedger row per consent
    with consent_method="onboarding" (the completion marker the status
    endpoint checks). Idempotent: repeating completion just appends rows.
    """
    if current_user.role in STAFF_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Onboarding wizard is only available for student accounts.",
        )

    language = current_user.preferences.preferred_language if current_user.preferences else "id"

    try:
        for field, consent_type in _ONBOARDING_CONSENT_FIELDS:
            granted = bool(getattr(payload, field))
            setattr(current_user, field, granted)
            db.add(
                UserConsentLedger(
                    user_id=current_user.id,
                    consent_type=consent_type,
                    granted=granted,
                    consent_version="v1.0",
                    consent_language=language,
                    consent_method="onboarding",
                    timestamp=datetime.utcnow(),
                )
            )

        # Email check-ins: preferences mirror + legacy users column, same as
        # PUT /profile/settings/checkins (set_checkins_opt_in provisions the
        # preferences row when missing).
        await set_checkins_opt_in(db, user=current_user, allow=payload.allow_email_checkins)
        if hasattr(current_user, "allow_email_checkins"):
            current_user.allow_email_checkins = payload.allow_email_checkins
        current_user.updated_at = datetime.utcnow()
        db.add(current_user)

        await db.commit()
        await db.refresh(current_user)
    except Exception as exc:
        await db.rollback()
        logger.error("Failed to complete onboarding for user %s", current_user.id, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save onboarding choices.",
        ) from exc

    logger.info(
        "Onboarding completed for user %s (ai_memory=%s proactive=%s peer=%s research=%s "
        "data_sharing=%s email_checkins=%s)",
        current_user.id,
        payload.consent_ai_memory,
        payload.consent_proactive_chat,
        payload.consent_peer_support,
        payload.consent_research,
        payload.consent_data_sharing,
        payload.allow_email_checkins,
    )
    return OnboardingCompleteResponse(current=_current_consents(current_user))
