"""Peer-support pairing lifecycle and supporter/supervisor selection."""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import List, Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.domains.mental_health.models import (
    Case,
    CaseStatusEnum,
    Counselor,
    PeerSupportPairing,
)
from app.models.user import User

logger = logging.getLogger(__name__)

CLOSE_REASON_STUDENT = "closed_by_student"
CLOSE_REASON_SUPPORTER = "closed_by_supporter"
CLOSE_REASON_ESCALATED = "escalated_to_counselor"


async def select_supporter_for_assignment(db: AsyncSession) -> Optional[int]:
    """Pick the least-loaded accepting peer supporter (CMA peer pool)."""
    rows = (
        await db.execute(
            select(Counselor.id)
            .join(User, User.id == Counselor.user_id)
            .where(
                User.role == "peer_supporter",
                User.is_active == True,  # noqa: E712
                Counselor.is_available == True,  # noqa: E712
                Counselor.accepts_peer_cases == True,  # noqa: E712
            )
        )
    ).scalars().all()

    if not rows:
        return None

    open_statuses = (CaseStatusEnum.new, CaseStatusEnum.in_progress, CaseStatusEnum.waiting)
    best_id: Optional[int] = None
    best_load: Optional[int] = None
    for supporter_profile_id in rows:
        load = int(
            await db.scalar(
                select(func.count(Case.id)).where(
                    Case.assigned_to == str(supporter_profile_id),
                    Case.status.in_(open_statuses),
                )
            )
            or 0
        )
        if best_load is None or load < best_load:
            best_id = int(supporter_profile_id)
            best_load = load
    return best_id


async def select_supervisor_for_supporter(
    db: AsyncSession, supporter_profile_id: int
) -> Optional[int]:
    """Pick the least-loaded available professional counselor as supervisor."""
    rows = (
        await db.execute(
            select(Counselor.id)
            .join(User, User.id == Counselor.user_id)
            .where(
                User.role == "counselor",
                User.is_active == True,  # noqa: E712
                Counselor.is_available == True,  # noqa: E712
                Counselor.id != supporter_profile_id,
            )
        )
    ).scalars().all()

    if not rows:
        return None

    open_statuses = (CaseStatusEnum.new, CaseStatusEnum.in_progress, CaseStatusEnum.waiting)
    best_id: Optional[int] = None
    best_load: Optional[int] = None
    for supervisor_profile_id in rows:
        load = int(
            await db.scalar(
                select(func.count(Case.id)).where(
                    Case.assigned_to == str(supervisor_profile_id),
                    Case.status.in_(open_statuses),
                )
            )
            or 0
        )
        if best_load is None or load < best_load:
            best_id = int(supervisor_profile_id)
            best_load = load
    return best_id


async def get_active_pairing_for_student(
    db: AsyncSession, student_id: int
) -> Optional[PeerSupportPairing]:
    return (
        await db.execute(
            select(PeerSupportPairing)
            .where(
                PeerSupportPairing.student_id == student_id,
                PeerSupportPairing.status == "active",
            )
            .order_by(PeerSupportPairing.created_at.desc())
            .limit(1)
        )
    ).scalar_one_or_none()


async def create_pairing(
    db: AsyncSession,
    *,
    student: User,
    case_id: Optional[str] = None,
) -> PeerSupportPairing:
    """Create an active pairing: least-loaded supporter + auto supervisor."""
    if not bool(student.consent_peer_support):
        raise PermissionError("Peer support requires consent — enable it in your profile first.")

    existing = await get_active_pairing_for_student(db, student.id)
    if existing is not None:
        return existing

    supporter_profile_id = await select_supporter_for_assignment(db)
    if supporter_profile_id is None:
        raise RuntimeError(
            "No peer supporters are available right now. Please try again later "
            "or book a counselor appointment."
        )

    supervisor_profile_id = await select_supervisor_for_supporter(db, supporter_profile_id)

    pairing = PeerSupportPairing(
        supporter_id=supporter_profile_id,
        student_id=student.id,
        supervisor_id=supervisor_profile_id,
        case_id=case_id,
        status="active",
    )
    db.add(pairing)
    await db.flush()
    logger.info(
        "Peer pairing created: pairing=%s student=%s supporter=%s supervisor=%s",
        pairing.id,
        student.id,
        supporter_profile_id,
        supervisor_profile_id,
    )
    return pairing


def _profile_id_for(user: User) -> Optional[int]:
    """Resolve the Counselor profile id for a supporter/supervisor user."""
    profile = getattr(user, "counselor_profile", None)
    return profile.id if profile is not None else None


def is_pairing_participant(pairing: PeerSupportPairing, user: User) -> bool:
    """Supporter, student, or supervisor — the three roles allowed in-thread."""
    if user.role == "peer_supporter":
        return pairing.supporter_id == _profile_id_for(user)
    if pairing.student_id == user.id:
        return True
    if user.role == "counselor" and pairing.supervisor_id == _profile_id_for(user):
        return True
    return False


async def load_pairing_for_user(
    db: AsyncSession, pairing_id: int, user: User
) -> Optional[PeerSupportPairing]:
    """Load a pairing if the user is a participant (supporter/student/supervisor)."""
    pairing = (
        await db.execute(
            select(PeerSupportPairing)
            .options(
                selectinload(PeerSupportPairing.supporter),
                selectinload(PeerSupportPairing.supervisor),
            )
            .where(PeerSupportPairing.id == pairing_id)
        )
    ).scalar_one_or_none()
    if pairing is None:
        return None

    if user.role == "counselor" and pairing.supervisor_id is not None:
        profile = (
            await db.execute(select(Counselor.id).where(Counselor.user_id == user.id))
        ).scalar_one_or_none()
        if profile is not None and pairing.supervisor_id == int(profile):
            return pairing

    if pairing.student_id == user.id:
        return pairing

    if user.role == "peer_supporter":
        profile = (
            await db.execute(select(Counselor.id).where(Counselor.user_id == user.id))
        ).scalar_one_or_none()
        if profile is not None and pairing.supporter_id == int(profile):
            return pairing

    return None


async def close_pairing(
    db: AsyncSession,
    pairing: PeerSupportPairing,
    *,
    reason: str,
    actor_user_id: int,
) -> PeerSupportPairing:
    pairing.status = "closed"
    pairing.close_reason = reason
    pairing.closed_at = datetime.now(timezone.utc)
    db.add(pairing)
    await db.flush()
    logger.info(
        "Peer pairing closed: pairing=%s by user=%s reason=%s",
        pairing.id,
        actor_user_id,
        reason,
    )
    return pairing


async def list_pairings_for_supporter(
    db: AsyncSession, supporter_profile_id: int
) -> List[PeerSupportPairing]:
    """All pairings for a supporter (active first, then closed)."""
    rows = (
        await db.execute(
            select(PeerSupportPairing)
            .where(PeerSupportPairing.supporter_id == supporter_profile_id)
            .order_by(PeerSupportPairing.created_at.desc())
            .limit(100)
        )
    ).scalars().all()
    return list(rows)
