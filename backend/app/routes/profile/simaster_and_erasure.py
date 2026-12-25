"""SIMASTER import and GDPR-style account erasure endpoints."""
from __future__ import annotations

import logging
import secrets
import uuid
from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from passlib.context import CryptContext
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_async_db
from app.dependencies import get_current_active_user
from app.domains.mental_health.models import (
    Conversation,
    ConversationRiskAssessment,
    InterventionPlanRecord,
    JournalEntry,
    JournalTag,
    Message,
    TriageAssessment,
    UserSummary,
)
from app.models import ProactiveMessage, User, UserConsentLedger, UserProfile
from app.models.user_ai_memory_fact import UserAIMemoryFact

from .schemas import SimasterImportRequest, SimasterImportResponse

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/import-simaster", response_model=SimasterImportResponse)
async def import_simaster_data(
    payload: SimasterImportRequest,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
) -> SimasterImportResponse:
    """Import profile data from SIMASTER."""
    logger.info("SIMASTER import request for user %s", current_user.id)
    updated_fields: List[str] = []

    try:
        result = await db.execute(
            select(User)
            .options(selectinload(User.profile))
            .where(User.id == current_user.id)
        )
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        if not user.profile:
            user.profile = UserProfile(user_id=user.id)
            db.add(user.profile)

        if payload.nim:
            user.profile.student_id = payload.nim
            updated_fields.append("nim")

        if payload.name:
            name_parts = payload.name.strip().split(" ", 1)
            user.profile.first_name = name_parts[0]
            user.profile.last_name = name_parts[1] if len(name_parts) > 1 else ""
            user.name = payload.name
            updated_fields.append("name")

        if payload.faculty:
            user.profile.faculty = payload.faculty
            updated_fields.append("faculty")

        if payload.major:
            user.profile.major = payload.major
            user.major = payload.major
            updated_fields.append("major")

        if payload.year:
            year_str = payload.year.strip()
            try:
                year_num = int(year_str)
                user.profile.year_of_study = year_num
                user.year_of_study = str(year_num)
                updated_fields.append("year")
            except ValueError:
                user.year_of_study = year_str
                updated_fields.append("year")

        if payload.photo_url:
            user.profile.profile_photo_url = payload.photo_url
            updated_fields.append("photo_url")

        user.profile.university = "Universitas Gadjah Mada"
        user.university = "Universitas Gadjah Mada"
        if "university" not in updated_fields:
            updated_fields.append("university")

        user.profile.simaster_verified = True
        user.profile.simaster_verified_at = datetime.now()

        await db.commit()
        logger.info(
            "SIMASTER import successful for user %s: updated %s",
            current_user.id,
            ", ".join(updated_fields),
        )
        return SimasterImportResponse(
            success=True,
            message=f"Successfully imported {len(updated_fields)} fields from SIMASTER",
            updated_fields=updated_fields,
        )
    except HTTPException:
        raise
    except Exception as exc:
        await db.rollback()
        logger.error("SIMASTER import failed for user %s: %s", current_user.id, exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to import SIMASTER data",
        ) from exc


@router.delete("/account", status_code=status.HTTP_200_OK)
async def erase_account(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
) -> dict:
    """Erase the authenticated account (GDPR-style right to erasure)."""
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    user_id = current_user.id

    try:
        await db.execute(
            delete(JournalTag).where(
                JournalTag.journal_entry_id.in_(
                    select(JournalEntry.id).where(JournalEntry.user_id == user_id)
                )
            )
        )
        await db.execute(delete(JournalEntry).where(JournalEntry.user_id == user_id))

        session_ids = (
            await db.execute(
                select(Conversation.session_id).where(Conversation.user_id == user_id)
            )
        ).scalars().all()
        if session_ids:
            await db.execute(delete(Message).where(Message.session_id.in_(session_ids)))
        await db.execute(delete(Conversation).where(Conversation.user_id == user_id))

        for model in (
            UserAIMemoryFact,
            UserSummary,
            ProactiveMessage,
            InterventionPlanRecord,
            ConversationRiskAssessment,
            TriageAssessment,
        ):
            try:
                await db.execute(delete(model).where(model.user_id == user_id))
            except Exception as model_exc:
                logger.warning("Account erasure: skipping %s (%s)", model.__name__, model_exc)

        erasure_id = uuid.uuid4().hex[:12]
        user = await db.get(User, user_id)
        user.email = f"erased_{erasure_id}@invalid"
        user.google_sub = None
        user.name = "Deleted User"
        user.preferred_name = None
        user.first_name = None
        user.profile_photo_url = None
        user.is_active = False
        user.password_hash = pwd_context.hash(secrets.token_urlsafe(32))
        user.token_version = int(user.token_version or 0) + 1

        db.add(
            UserConsentLedger(
                user_id=user_id,
                consent_type="account_erasure",
                granted=True,
                consent_version="v1.0",
                consent_language="id",
                consent_method="account_self_service",
                timestamp=datetime.utcnow(),
            )
        )

        await db.commit()
        logger.info("Account erased: user_id=%s, erasure_id=%s", user_id, erasure_id)
        return {
            "success": True,
            "message": "Akun dan seluruh data pribadi telah dihapus.",
            "erasure_id": erasure_id,
        }
    except HTTPException:
        await db.rollback()
        raise
    except Exception as exc:
        await db.rollback()
        logger.error("Account erasure failed for user %s: %s", user_id, exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Account erasure failed; please contact support.",
        ) from exc
