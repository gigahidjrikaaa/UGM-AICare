"""Read-only query endpoints for admin user management."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.models import Appointment, Conversation, JournalEntry
from app.models import User, UserBadge, UserProfile
from app.models.agent_user import AgentUser
from app.models.user_audit_log import UserAuditLog
from app.routes.admin.utils import (
    build_avatar_url,
    decrypt_user_email,
    decrypt_user_field,
    get_user_stats,
    hash_user_id,
)
from app.schemas.admin import (
    AdminUserLogItem,
    AgentUserSummary,
    UserDetailResponse,
    UserListItem,
    UsersResponse,
)
from app.services.user_normalization import (
    allow_email_checkins as allow_email_checkins_for_user,
    check_in_code as check_in_code_for_user,
    clinical_snapshot,
    ensure_user_normalized_tables,
)

from .helpers import _coerce_date, _ensure_admin_only

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/agent-users", response_model=List[AgentUserSummary])
async def list_agent_users(
    role: Optional[str] = Query(None, description="Filter by agent role"),
    search: Optional[str] = Query(None, description="Search by agent identifier"),
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> List[AgentUserSummary]:
    """Return agent/counselor accounts available for assignments."""
    logger.info(
        "Admin %s requesting agent users (role=%s, search=%s)",
        admin_user.id,
        role,
        search,
    )

    stmt = select(AgentUser).order_by(AgentUser.created_at.desc())
    if role:
        stmt = stmt.where(AgentUser.role == role)
    if search:
        stmt = stmt.where(AgentUser.id.ilike(f"%{search}%"))

    result = await db.execute(stmt)
    agents = result.scalars().all()
    return [AgentUserSummary.model_validate(agent) for agent in agents]


@router.get("/users", response_model=UsersResponse)
async def get_users(
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(20, ge=1, le=100, description="Items per page"),
    search: Optional[str] = Query(None, description="Search by email or google_sub"),
    role: Optional[str] = Query(None, description="Filter by role (user, counselor, admin, guest)"),
    sort_by: str = Query("id", description="Sort field"),
    sort_order: str = Query("desc", description="Sort order (asc/desc)"),
    active_only: bool = Query(False, description="Show only users active in the last 30 days"),
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
):
    """Get paginated list of users with statistics."""
    logger.info(
        "Admin %s requesting users list (page %s, limit %s)",
        admin_user.id,
        page,
        limit,
    )

    base_query = (
        select(
            User,
            func.count(JournalEntry.id).label("journal_count"),
            func.count(Conversation.id).label("conversation_count"),
            func.count(UserBadge.id).label("badge_count"),
            func.count(Appointment.id).label("appointment_count"),
        )
        .outerjoin(JournalEntry, User.id == JournalEntry.user_id)
        .outerjoin(Conversation, User.id == Conversation.user_id)
        .outerjoin(UserBadge, User.id == UserBadge.user_id)
        .outerjoin(Appointment, User.id == Appointment.user_id)
        .outerjoin(UserProfile, User.id == UserProfile.user_id)
        .options(
            selectinload(User.profile),
            selectinload(User.preferences),
            selectinload(User.clinical_record),
        )
        .group_by(User.id)
    )

    if search:
        pattern = f"%{search}%"
        base_query = base_query.filter(
            or_(User.email.ilike(pattern), User.google_sub.ilike(pattern))
        )

    if role:
        normalized_role = role.strip().lower()
        base_query = base_query.filter(func.lower(User.role) == normalized_role)

    if active_only:
        thirty_days_ago = datetime.now().date() - timedelta(days=30)
        base_query = base_query.filter(
            func.coalesce(UserProfile.last_activity_date, User.last_activity_date) >= thirty_days_ago
        )

    count_query = select(func.count()).select_from(base_query.subquery())
    total_count = (await db.execute(count_query)).scalar() or 0

    sort_column = getattr(User, sort_by, User.id)
    ordered_query = base_query.order_by(
        desc(sort_column) if sort_order.lower() == "desc" else asc(sort_column)
    )

    offset = (page - 1) * limit
    rows = (await db.execute(ordered_query.offset(offset).limit(limit))).all()

    users: List[UserListItem] = []
    for user_obj, journal_count, conversation_count, badge_count, appointment_count in rows:
        email_plain = decrypt_user_email(user_obj.email)
        avatar_url = build_avatar_url(
            email_plain,
            user_obj.id,
            profile_photo_url=user_obj.profile.profile_photo_url if user_obj.profile else None,
        )
        lad = _coerce_date(
            (user_obj.profile.last_activity_date if user_obj.profile else None)
            or user_obj.last_activity_date
        )
        users.append(
            UserListItem(
                id=user_obj.id,
                email=email_plain,
                google_sub=user_obj.google_sub,
                wallet_address=user_obj.wallet_address,
                sentiment_score=(
                    user_obj.profile.sentiment_score if user_obj.profile else user_obj.sentiment_score
                ),
                current_streak=(
                    user_obj.profile.current_streak if user_obj.profile else user_obj.current_streak
                ),
                longest_streak=(
                    user_obj.profile.longest_streak if user_obj.profile else user_obj.longest_streak
                ),
                last_activity_date=lad,
                allow_email_checkins=allow_email_checkins_for_user(user_obj),
                role=getattr(user_obj, "role", "user"),
                is_active=user_obj.is_active,
                created_at=user_obj.created_at,
                avatar_url=avatar_url,
                check_in_code=check_in_code_for_user(user_obj) or user_obj.check_in_code,
                user_hash=hash_user_id(user_obj.id),
                total_journal_entries=journal_count or 0,
                total_conversations=conversation_count or 0,
                total_badges=badge_count or 0,
                total_appointments=appointment_count or 0,
                last_login=user_obj.last_login,
            )
        )

    stats = await get_user_stats(db)
    return UsersResponse(users=users, total_count=total_count, stats=stats)


@router.get("/users/{user_id}", response_model=UserDetailResponse)
async def get_user_detail(
    user_id: int,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
):
    """Retrieve full details for a single user."""
    logger.info("Admin %s requesting user detail %s", admin_user.id, user_id)
    user = (
        await db.execute(
            select(User)
            .options(
                selectinload(User.profile),
                selectinload(User.preferences),
                selectinload(User.clinical_record),
                selectinload(User.emergency_contacts),
            )
            .where(User.id == user_id)
        )
    ).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    await ensure_user_normalized_tables(db, user)

    email_plain = decrypt_user_email(user.email)
    avatar_url = build_avatar_url(
        email_plain,
        user.id,
        size=192,
        profile_photo_url=user.profile.profile_photo_url if user.profile else None,
    )

    journals = (
        await db.execute(
            select(JournalEntry)
            .filter(JournalEntry.user_id == user_id)
            .order_by(desc(JournalEntry.created_at))
            .limit(10)
        )
    ).scalars().all()
    conversations = (
        await db.execute(
            select(Conversation)
            .filter(Conversation.user_id == user_id)
            .order_by(desc(Conversation.timestamp))
            .limit(10)
        )
    ).scalars().all()
    badges = (
        await db.execute(select(UserBadge).filter(UserBadge.user_id == user_id))
    ).scalars().all()
    appointments = (
        await db.execute(select(Appointment).filter(Appointment.user_id == user_id))
    ).scalars().all()

    lad = _coerce_date(
        (user.profile.last_activity_date if user.profile else None) or user.last_activity_date
    )
    clinical = clinical_snapshot(user)
    emergency_contact = user.emergency_contacts[0] if user.emergency_contacts else None

    return UserDetailResponse(
        id=user.id,
        email=email_plain,
        google_sub=user.google_sub,
        wallet_address=user.wallet_address,
        sentiment_score=(user.profile.sentiment_score if user.profile else user.sentiment_score),
        current_streak=(user.profile.current_streak if user.profile else user.current_streak),
        longest_streak=(user.profile.longest_streak if user.profile else user.longest_streak),
        last_activity_date=lad,
        allow_email_checkins=allow_email_checkins_for_user(user),
        role=user.role,
        is_active=user.is_active,
        created_at=user.created_at,
        avatar_url=avatar_url,
        check_in_code=check_in_code_for_user(user) or user.check_in_code,
        preferred_name=decrypt_user_field(user.profile.preferred_name if user.profile else None),
        pronouns=decrypt_user_field(user.profile.pronouns if user.profile else None),
        alternate_phone=decrypt_user_field(user.profile.alternate_phone if user.profile else None),
        emergency_contact_name=decrypt_user_field(
            emergency_contact.full_name if emergency_contact else None
        ),
        emergency_contact_relationship=decrypt_user_field(
            emergency_contact.relationship_to_user if emergency_contact else None
        ),
        emergency_contact_phone=decrypt_user_field(
            emergency_contact.phone if emergency_contact else None
        ),
        emergency_contact_email=decrypt_user_field(
            emergency_contact.email if emergency_contact else None
        ),
        risk_level=decrypt_user_field(clinical.risk_level),
        clinical_summary=decrypt_user_field(clinical.clinical_summary),
        primary_concerns=decrypt_user_field(clinical.primary_concerns),
        safety_plan_notes=decrypt_user_field(clinical.safety_plan_notes),
        current_therapist_name=decrypt_user_field(
            user.clinical_record.external_therapist_name if user.clinical_record else None
        ),
        current_therapist_contact=decrypt_user_field(
            user.clinical_record.external_therapist_contact if user.clinical_record else None
        ),
        therapy_modality=decrypt_user_field(
            user.clinical_record.therapy_modality if user.clinical_record else None
        ),
        therapy_frequency=decrypt_user_field(
            user.clinical_record.therapy_frequency if user.clinical_record else None
        ),
        therapy_notes=decrypt_user_field(
            getattr(user.clinical_record, "therapy_notes", None) if user.clinical_record else None
        ),
        consent_data_sharing=user.consent_data_sharing,
        consent_research=user.consent_research,
        consent_emergency_contact=user.consent_emergency_contact,
        consent_marketing=user.consent_marketing,
        preferred_language=decrypt_user_field(
            user.preferences.preferred_language if user.preferences else None
        ),
        preferred_timezone=decrypt_user_field(
            user.preferences.preferred_timezone if user.preferences else None
        ),
        accessibility_needs=decrypt_user_field(
            user.preferences.accessibility_notes if user.preferences else None
        ),
        communication_preferences=decrypt_user_field(
            user.preferences.communication_preferences if user.preferences else None
        ),
        interface_preferences=decrypt_user_field(
            user.preferences.interface_preferences if user.preferences else None
        ),
        aicare_team_notes=decrypt_user_field(
            user.clinical_record.aicare_team_notes if user.clinical_record else None
        ),
        journal_entries=[j.__dict__ for j in journals],
        recent_conversations=[c.__dict__ for c in conversations],
        badges=[b.__dict__ for b in badges],
        appointments=[a.__dict__ for a in appointments],
    )


@router.get("/users/{user_id}/logs", response_model=List[AdminUserLogItem])
async def get_user_logs(
    user_id: int,
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> List[AdminUserLogItem]:
    """Return audit log entries performed by a given user (best-effort)."""
    _ensure_admin_only(admin_user)

    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    stmt = (
        select(UserAuditLog)
        .where(UserAuditLog.changed_by_user_id == user_id)
        .order_by(UserAuditLog.timestamp.desc())
        .limit(limit)
    )
    rows = (await db.execute(stmt)).scalars().all()
    out: List[AdminUserLogItem] = []
    for row in rows:
        activity = f"{row.action} {row.table_name}"
        if row.change_reason:
            activity = f"{activity}: {row.change_reason}"
        out.append(AdminUserLogItem(timestamp=row.timestamp, activity=activity))
    return out
