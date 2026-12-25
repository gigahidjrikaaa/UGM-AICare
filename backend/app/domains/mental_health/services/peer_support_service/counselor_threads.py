"""Counselor <-> student messaging thread routing and queries."""

from __future__ import annotations

import hashlib
import logging
from typing import List, Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.models import (
    Case,
    CaseStatusEnum,
    Counselor,
    CounselorThread,
)
from app.models.user import User

logger = logging.getLogger(__name__)


async def select_counselor_for_thread(db: AsyncSession) -> Optional[int]:
    """Least-loaded available professional counselor for a new thread."""
    rows = (
        await db.execute(
            select(Counselor.id)
            .join(User, User.id == Counselor.user_id)
            .where(
                User.role == "counselor",
                User.is_active == True,  # noqa: E712
                Counselor.is_available == True,  # noqa: E712
            )
        )
    ).scalars().all()

    if not rows:
        return None

    open_statuses = (CaseStatusEnum.new, CaseStatusEnum.in_progress, CaseStatusEnum.waiting)
    best_id: Optional[int] = None
    best_load: Optional[int] = None
    for counselor_profile_id in rows:
        load = int(
            await db.scalar(
                select(func.count(Case.id)).where(
                    Case.assigned_to == str(counselor_profile_id),
                    Case.status.in_(open_statuses),
                )
            )
            or 0
        )
        if best_load is None or load < best_load:
            best_id = int(counselor_profile_id)
            best_load = load
    return best_id


async def get_counselor_thread_for_student(
    db: AsyncSession, student_id: int, counselor_profile_id: int
) -> Optional[CounselorThread]:
    return (
        await db.execute(
            select(CounselorThread)
            .where(
                CounselorThread.student_id == student_id,
                CounselorThread.counselor_id == counselor_profile_id,
                CounselorThread.status == "active",
            )
            .order_by(CounselorThread.created_at.desc())
            .limit(1)
        )
    ).scalar_one_or_none()


async def get_or_create_counselor_thread(
    db: AsyncSession,
    *,
    student: User,
    counselor_profile_id: Optional[int] = None,
    case_id: Optional[str] = None,
) -> CounselorThread:
    """Route to the counselor assigned to the student's latest active case
    when no explicit counselor is given; fall back to the least-loaded
    available counselor. Always returns an active thread (existing or new)."""
    if counselor_profile_id is None:
        user_hash = hashlib.sha256(f"user_{student.id}".encode()).hexdigest()[:16]
        latest_case = (
            await db.execute(
                select(Case)
                .where(
                    Case.user_hash == user_hash,
                    Case.status.in_(
                        (CaseStatusEnum.new, CaseStatusEnum.in_progress, CaseStatusEnum.waiting)
                    ),
                    Case.assigned_to.is_not(None),
                )
                .order_by(Case.created_at.desc())
                .limit(1)
            )
        ).scalar_one_or_none()
        if latest_case is not None:
            try:
                counselor_profile_id = int(str(latest_case.assigned_to))
            except ValueError:
                counselor_profile_id = None

    if counselor_profile_id is not None:
        profile = (
            await db.execute(select(Counselor).where(Counselor.id == counselor_profile_id))
        ).scalar_one_or_none()
        if profile is None:
            counselor_profile_id = None

    if counselor_profile_id is None:
        counselor_profile_id = await select_counselor_for_thread(db)
    if counselor_profile_id is None:
        raise RuntimeError("No counselors are available right now. Please try again later.")

    existing = await get_counselor_thread_for_student(db, student.id, counselor_profile_id)
    if existing is not None:
        return existing

    thread = CounselorThread(
        counselor_id=counselor_profile_id,
        student_id=student.id,
        case_id=case_id,
        status="active",
    )
    db.add(thread)
    await db.flush()
    logger.info(
        "Counselor thread created: thread=%s student=%s counselor=%s",
        thread.id,
        student.id,
        counselor_profile_id,
    )
    return thread


async def list_counselor_threads_for_student(
    db: AsyncSession, student_id: int
) -> List[CounselorThread]:
    rows = (
        await db.execute(
            select(CounselorThread)
            .where(CounselorThread.student_id == student_id)
            .order_by(
                CounselorThread.last_message_at.desc().nullslast(),
                CounselorThread.created_at.desc(),
            )
            .limit(50)
        )
    ).scalars().all()
    return list(rows)


async def list_counselor_threads_for_counselor(
    db: AsyncSession, counselor_profile_id: int
) -> List[CounselorThread]:
    rows = (
        await db.execute(
            select(CounselorThread)
            .where(CounselorThread.counselor_id == counselor_profile_id)
            .order_by(
                CounselorThread.last_message_at.desc().nullslast(),
                CounselorThread.created_at.desc(),
            )
            .limit(100)
        )
    ).scalars().all()
    return list(rows)


async def load_counselor_thread_for_user(
    db: AsyncSession, thread_id: int, user: User
) -> Optional[CounselorThread]:
    thread = (
        await db.execute(select(CounselorThread).where(CounselorThread.id == thread_id))
    ).scalar_one_or_none()
    if thread is None:
        return None
    if thread.student_id == user.id:
        return thread
    if user.role in ("counselor", "peer_supporter", "admin"):
        profile = (
            await db.execute(select(Counselor).where(Counselor.user_id == user.id))
        ).scalar_one_or_none()
        if profile is not None and thread.counselor_id == int(profile.id):
            return thread
    return None
