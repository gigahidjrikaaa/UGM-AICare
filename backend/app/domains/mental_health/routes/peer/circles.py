"""Moderated peer circle endpoints."""

from __future__ import annotations

from collections import defaultdict
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limiter import check_rate_limit_dependency
from app.database import get_async_db
from app.dependencies import get_current_active_user
from app.domains.mental_health.models import Counselor, PeerCircle, PeerCircleMember
from app.domains.mental_health.services import peer_support_service
from app.models.user import User

from .helpers import _broadcast_peer_message, _require_consent, _serialize_message
from .schemas import CircleOut, MessageIn, MessageOut

router = APIRouter()


async def _circle_or_404(db: AsyncSession, circle_id: int) -> PeerCircle:
    circle = (
        await db.execute(
            select(PeerCircle).where(PeerCircle.id == circle_id, PeerCircle.is_active == True)  # noqa: E712
        )
    ).scalar_one_or_none()
    if circle is None:
        raise HTTPException(status_code=404, detail="Circle not found")
    return circle


async def _circle_member_ids(db: AsyncSession, circle_id: int) -> List[int]:
    rows = (
        await db.execute(
            select(PeerCircleMember.user_id).where(PeerCircleMember.circle_id == circle_id)
        )
    ).scalars().all()
    return [int(uid) for uid in rows]


async def _circle_context(db: AsyncSession, circle: PeerCircle, user: User):
    member_ids = await _circle_member_ids(db, circle.id)
    is_moderator = circle.moderator_id == user.id
    supervisor_profile = (
        await db.execute(select(Counselor).where(Counselor.id == circle.supervisor_id))
    ).scalar_one_or_none()
    is_supervisor = (
        user.role == "counselor"
        and supervisor_profile is not None
        and supervisor_profile.user_id == user.id
    )
    return member_ids, is_moderator, is_supervisor


async def _require_circle_access(
    db: AsyncSession, circle_id: int, current_user: User
) -> tuple[PeerCircle, List[int]]:
    """Moderator, member, or counselor-supervisor — else 404 (no enumeration)."""
    circle = await _circle_or_404(db, circle_id)
    member_ids, is_moderator, is_supervisor = await _circle_context(db, circle, current_user)
    if not (is_moderator or is_supervisor or current_user.id in member_ids):
        raise HTTPException(status_code=404, detail="Circle not found")
    return circle, member_ids


@router.get("/circles", response_model=List[CircleOut])
async def list_circles(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    circles = (
        await db.execute(
            select(PeerCircle)
            .where(PeerCircle.is_active == True)  # noqa: E712
            .order_by(PeerCircle.id.asc())
        )
    ).scalars().all()

    circle_ids = [circle.id for circle in circles]
    members_by_circle: dict[int, set[int]] = defaultdict(set)
    if circle_ids:
        member_rows = (
            await db.execute(
                select(PeerCircleMember.circle_id, PeerCircleMember.user_id).where(
                    PeerCircleMember.circle_id.in_(circle_ids)
                )
            )
        ).all()
        for circle_id, user_id in member_rows:
            members_by_circle[int(circle_id)].add(int(user_id))

    out: List[CircleOut] = []
    for circle in circles:
        member_ids = members_by_circle.get(int(circle.id), set())
        out.append(
            CircleOut(
                id=circle.id,
                name=circle.name,
                description=circle.description,
                is_active=circle.is_active,
                is_member=current_user.id in member_ids,
                member_count=len(member_ids),
            )
        )
    return out


@router.post("/circles/{circle_id}/join", response_model=CircleOut)
async def join_circle(
    circle_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    await _require_consent(current_user)
    circle = await _circle_or_404(db, circle_id)
    member_ids = await _circle_member_ids(db, circle.id)
    if current_user.id not in member_ids:
        db.add(PeerCircleMember(circle_id=circle.id, user_id=current_user.id))
        await db.commit()
    member_ids = await _circle_member_ids(db, circle.id)
    return CircleOut(
        id=circle.id,
        name=circle.name,
        description=circle.description,
        is_active=circle.is_active,
        is_member=True,
        member_count=len(member_ids),
    )


@router.post("/circles/{circle_id}/leave", response_model=CircleOut)
async def leave_circle(
    circle_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    circle = await _circle_or_404(db, circle_id)
    membership = (
        await db.execute(
            select(PeerCircleMember).where(
                PeerCircleMember.circle_id == circle.id,
                PeerCircleMember.user_id == current_user.id,
            )
        )
    ).scalar_one_or_none()
    if membership is not None:
        await db.delete(membership)
        await db.commit()
    member_ids = await _circle_member_ids(db, circle.id)
    return CircleOut(
        id=circle.id,
        name=circle.name,
        description=circle.description,
        is_active=circle.is_active,
        is_member=False,
        member_count=len(member_ids),
    )


@router.get("/circles/{circle_id}/messages", response_model=List[MessageOut])
async def get_circle_messages(
    circle_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    circle, _ = await _require_circle_access(db, circle_id, current_user)
    rows = await peer_support_service.list_messages(
        db, thread_type="circle", thread_id=circle.id
    )
    return [_serialize_message(m, current_user.id) for m in rows]


@router.post(
    "/circles/{circle_id}/messages",
    response_model=MessageOut,
    dependencies=[Depends(check_rate_limit_dependency)],
)
async def send_circle_message(
    circle_id: int,
    payload: MessageIn,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    await _require_consent(current_user)
    circle, member_ids = await _require_circle_access(db, circle_id, current_user)

    message, _crisis = await peer_support_service.create_message(
        db,
        thread_type="circle",
        thread_id=circle.id,
        sender=current_user,
        content=payload.content,
    )
    await db.commit()

    recipients = [uid for uid in member_ids if uid != current_user.id]
    if circle.moderator_id != current_user.id:
        recipients.append(circle.moderator_id)
    await _broadcast_peer_message(
        thread_type="circle",
        thread_id=circle.id,
        recipient_user_ids=recipients,
        message=message,
    )
    return _serialize_message(message, current_user.id)
