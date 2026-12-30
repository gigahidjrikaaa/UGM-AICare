"""Shared helper utilities for peer-support routes."""

from __future__ import annotations

import logging
from hashlib import sha256
from typing import List, Optional, Sequence

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.models import Counselor, PeerMessage, PeerSupportPairing
from app.domains.mental_health.services import peer_support_service
from app.models.user import User

from .schemas import MessageOut, PairingOut, SupporterOut

logger = logging.getLogger(__name__)


async def _supporter_profile_for(db: AsyncSession, user: User) -> Optional[Counselor]:
    return (
        await db.execute(select(Counselor).where(Counselor.user_id == user.id))
    ).scalar_one_or_none()


async def _require_consent(user: User) -> None:
    if not bool(getattr(user, "consent_peer_support", False)):
        raise HTTPException(
            status_code=403,
            detail="Peer support requires consent — enable it in your profile first.",
        )


async def _load_pairing_or_404(
    pairing_id: int, current_user: User, db: AsyncSession
) -> PeerSupportPairing:
    pairing = await peer_support_service.load_pairing_for_user(db, pairing_id, current_user)
    if pairing is None:
        raise HTTPException(status_code=404, detail="Pairing not found")
    return pairing


def _build_pairing_out(
    pairing: PeerSupportPairing,
    supporter: Optional[Counselor],
    viewer: User,
) -> PairingOut:
    supporter_out = (
        SupporterOut(
            profile_id=supporter.id,
            name=supporter.name,
            peer_bio=supporter.peer_bio,
        )
        if supporter
        else None
    )

    student_hashed = (
        sha256(f"peer_{pairing.student_id}".encode()).hexdigest()[:12]
        if viewer.role in ("counselor", "peer_supporter")
        else None
    )
    return PairingOut(
        id=pairing.id,
        status=pairing.status,
        created_at=pairing.created_at,
        supporter=supporter_out,
        student_hashed=student_hashed,
        case_id=pairing.case_id,
        close_reason=pairing.close_reason,
    )


async def _serialize_pairing(
    db: AsyncSession, pairing: PeerSupportPairing, viewer: User
) -> PairingOut:
    supporter = (
        await db.execute(select(Counselor).where(Counselor.id == pairing.supporter_id))
    ).scalar_one_or_none()
    return _build_pairing_out(pairing, supporter, viewer)


async def _serialize_pairings_batch(
    db: AsyncSession, pairings: Sequence[PeerSupportPairing], viewer: User
) -> List[PairingOut]:
    """Serialize multiple pairings with a single Counselor lookup query."""
    if not pairings:
        return []
    supporter_ids = list(
        {p.supporter_id for p in pairings if p.supporter_id is not None}
    )
    supporters_by_id: dict[int, Counselor] = {}
    if supporter_ids:
        rows = (
            await db.execute(select(Counselor).where(Counselor.id.in_(supporter_ids)))
        ).scalars().all()
        supporters_by_id = {int(c.id): c for c in rows}
    return [
        _build_pairing_out(
            p,
            supporters_by_id.get(int(p.supporter_id)) if p.supporter_id is not None else None,
            viewer,
        )
        for p in pairings
    ]


def _serialize_message(msg: PeerMessage, viewer_id: int) -> MessageOut:
    return MessageOut(
        id=msg.id,
        sender_id=msg.sender_id,
        sender_role=None,
        content=msg.content_redacted,
        created_at=msg.created_at,
        crisis_flagged=False,
    )


async def _broadcast_peer_message(
    *,
    thread_type: str,
    thread_id: int,
    recipient_user_ids: List[int],
    message: PeerMessage,
) -> None:
    try:
        from app.services.sse_broadcaster import get_broadcaster

        payload = {
            "thread_type": thread_type,
            "thread_id": thread_id,
            "message_id": message.id,
            "sender_id": message.sender_id,
            "content": message.content_redacted,
            "created_at": message.created_at.isoformat() if message.created_at else None,
        }
        for user_id in recipient_user_ids:
            await get_broadcaster().broadcast("peer_message", payload, user_id=user_id)
    except Exception:
        logger.warning("peer_message SSE broadcast failed (row persisted)", exc_info=True)
