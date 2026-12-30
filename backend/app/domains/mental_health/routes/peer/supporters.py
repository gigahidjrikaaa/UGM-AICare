"""Supporter and supervisor endpoints for peer-support pairings."""

from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_current_active_user
from app.domains.mental_health.models import PeerSupportPairing
from app.domains.mental_health.services import peer_support_service
from app.models.user import User

from .helpers import (
    _load_pairing_or_404,
    _serialize_pairing,
    _serialize_pairings_batch,
    _supporter_profile_for,
)
from .schemas import PairingOut, PairingRequestResponse

router = APIRouter()


@router.get("/assignments", response_model=List[PairingOut])
async def list_my_assignments(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    if current_user.role == "peer_supporter":
        profile = await _supporter_profile_for(db, current_user)
        if profile is None:
            return []
        rows = (
            await db.execute(
                select(PeerSupportPairing)
                .where(PeerSupportPairing.supporter_id == profile.id)
                .order_by(PeerSupportPairing.created_at.desc())
                .limit(100)
            )
        ).scalars().all()
    elif current_user.role in ("counselor", "admin"):
        profile = await _supporter_profile_for(db, current_user)
        if profile is None:
            return []
        rows = (
            await db.execute(
                select(PeerSupportPairing)
                .where(PeerSupportPairing.supervisor_id == profile.id)
                .order_by(PeerSupportPairing.created_at.desc())
                .limit(100)
            )
        ).scalars().all()
    else:
        raise HTTPException(status_code=403, detail="Supporter access required")

    return await _serialize_pairings_batch(db, rows, current_user)


@router.get("/supervision", response_model=List[PairingOut])
async def list_supervised_pairings(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    """Pairings the counselor supervises (read-only oversight)."""
    if current_user.role not in ("counselor", "admin"):
        raise HTTPException(status_code=403, detail="Counselor access required")
    profile = await _supporter_profile_for(db, current_user)
    if profile is None:
        return []
    rows = (
        await db.execute(
            select(PeerSupportPairing)
            .where(PeerSupportPairing.supervisor_id == profile.id)
            .order_by(PeerSupportPairing.created_at.desc())
            .limit(100)
        )
    ).scalars().all()
    return await _serialize_pairings_batch(db, rows, current_user)


@router.post("/threads/pairing/{pairing_id}/escalate", response_model=PairingRequestResponse)
async def escalate_pairing(
    pairing_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    """Supporter hands the case up: closes the pairing and alerts supervisors."""
    if current_user.role != "peer_supporter":
        raise HTTPException(status_code=403, detail="Supporter access required")
    pairing = await _load_pairing_or_404(pairing_id, current_user, db)
    await peer_support_service.close_pairing(
        db,
        pairing,
        reason=peer_support_service.CLOSE_REASON_ESCALATED,
        actor_user_id=current_user.id,
    )
    await db.commit()

    from app.models.alerts import AlertSeverity
    from app.services.event_sse_bridge import create_user_risk_counselor_alert

    await create_user_risk_counselor_alert(
        user_id=pairing.student_id,
        title="Peer Support Escalation",
        message=(
            "A peer supporter escalated their support pairing — the situation "
            "needs professional review."
        ),
        severity=AlertSeverity.HIGH,
        detail={"pairing_id": pairing.id, "detection_type": "peer_escalation"},
    )
    return PairingRequestResponse(pairing=await _serialize_pairing(db, pairing, current_user))
