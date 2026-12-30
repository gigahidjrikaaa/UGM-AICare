"""Student pairing, consent, and 1-on-1 pairing thread endpoints."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limiter import check_rate_limit_dependency
from app.database import get_async_db
from app.dependencies import get_current_active_user
from app.domains.mental_health.models import Counselor, PeerSupportPairing
from app.domains.mental_health.services import peer_support_service
from app.models.user import User

from .helpers import (
    _broadcast_peer_message,
    _load_pairing_or_404,
    _require_consent,
    _serialize_message,
    _serialize_pairing,
)
from .schemas import (
    MessageIn,
    MessageOut,
    PairingRequest,
    PairingRequestResponse,
    PeerConsentResponse,
)

router = APIRouter()


@router.post(
    "/requests",
    response_model=PairingRequestResponse,
    dependencies=[Depends(check_rate_limit_dependency)],
)
async def request_peer_support(
    payload: PairingRequest | None = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    """Request peer support: creates (or returns) the active pairing."""
    await _require_consent(current_user)
    case_id = payload.case_id if payload else None
    try:
        pairing = await peer_support_service.create_pairing(
            db, student=current_user, case_id=case_id
        )
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    await db.commit()
    return PairingRequestResponse(pairing=await _serialize_pairing(db, pairing, current_user))


@router.get("/me", response_model=Optional[PairingRequestResponse])
async def get_my_pairing(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    pairing = await peer_support_service.get_active_pairing_for_student(db, current_user.id)
    if pairing is None:
        return None
    return PairingRequestResponse(pairing=await _serialize_pairing(db, pairing, current_user))


@router.get("/consent", response_model=PeerConsentResponse)
async def get_peer_consent(
    current_user: User = Depends(get_current_active_user),
):
    return PeerConsentResponse(
        consent_peer_support=bool(getattr(current_user, "consent_peer_support", False))
    )


@router.put("/consent", response_model=PeerConsentResponse)
async def set_peer_consent(
    granted: bool = Query(..., alias="granted"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    from app.models import UserConsentLedger

    current_user.consent_peer_support = granted
    db.add(current_user)
    db.add(
        UserConsentLedger(
            user_id=current_user.id,
            consent_type="peer_support",
            granted=granted,
            consent_version="v1.0",
            consent_language="id",
            consent_method="peer_support_page",
            timestamp=datetime.now(timezone.utc),
        )
    )
    await db.commit()
    return PeerConsentResponse(consent_peer_support=granted)


async def _pairing_recipients(
    db: AsyncSession, pairing: PeerSupportPairing, sender: User
) -> List[int]:
    """All participant user_ids except the sender."""
    recipients: List[int] = []
    if pairing.student_id != sender.id:
        recipients.append(pairing.student_id)
    profile_ids = [
        pid for pid in (pairing.supporter_id, pairing.supervisor_id) if pid is not None
    ]
    if profile_ids:
        rows = (
            await db.execute(
                select(Counselor.user_id).where(
                    Counselor.id.in_(profile_ids),
                    Counselor.user_id.is_not(None),
                )
            )
        ).scalars().all()
        for uid in rows:
            if uid is not None and int(uid) != sender.id:
                recipients.append(int(uid))
    return recipients


@router.get("/threads/pairing/{pairing_id}/messages", response_model=List[MessageOut])
async def get_pairing_messages(
    pairing_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    pairing = await _load_pairing_or_404(pairing_id, current_user, db)
    rows = await peer_support_service.list_messages(
        db, thread_type="pairing", thread_id=pairing.id
    )
    return [_serialize_message(m, current_user.id) for m in rows]


@router.post(
    "/threads/pairing/{pairing_id}/messages",
    response_model=MessageOut,
    dependencies=[Depends(check_rate_limit_dependency)],
)
async def send_pairing_message(
    pairing_id: int,
    payload: MessageIn,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    pairing = await _load_pairing_or_404(pairing_id, current_user, db)
    if pairing.status != "active":
        raise HTTPException(status_code=409, detail="This pairing is closed")

    if pairing.student_id == current_user.id:
        await _require_consent(current_user)

    message, crisis_flagged = await peer_support_service.create_message(
        db,
        thread_type="pairing",
        thread_id=pairing.id,
        sender=current_user,
        content=payload.content,
    )
    await db.commit()

    out = _serialize_message(message, current_user.id)
    out.crisis_flagged = crisis_flagged

    recipients = await _pairing_recipients(db, pairing, current_user)
    await _broadcast_peer_message(
        thread_type="pairing",
        thread_id=pairing.id,
        recipient_user_ids=recipients,
        message=message,
    )
    return out


@router.post("/threads/pairing/{pairing_id}/close", response_model=PairingRequestResponse)
async def close_pairing(
    pairing_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    pairing = await _load_pairing_or_404(pairing_id, current_user, db)
    if pairing.student_id != current_user.id and current_user.role != "peer_supporter":
        raise HTTPException(status_code=403, detail="Only the student or supporter can close")
    reason = (
        peer_support_service.CLOSE_REASON_STUDENT
        if pairing.student_id == current_user.id
        else peer_support_service.CLOSE_REASON_SUPPORTER
    )
    await peer_support_service.close_pairing(
        db, pairing, reason=reason, actor_user_id=current_user.id
    )
    await db.commit()
    return PairingRequestResponse(pairing=await _serialize_pairing(db, pairing, current_user))
