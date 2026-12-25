"""Counselor alerts and autopilot agent-decision endpoints."""

from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID as PyUUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.domains.mental_health.models import (
    Case,
    Conversation,
    Counselor as CounselorProfile,
)
from app.domains.mental_health.models.autopilot_actions import AutopilotAction
from app.domains.mental_health.models.quests import AttestationRecord
from app.models.alerts import Alert
from app.models.user import User

from .helpers import (
    _build_explorer_url,
    _counselor_audience_filter,
    _to_int,
    _to_str,
    require_counselor,
)
from .schemas import (
    CounselorAgentDecisionItem,
    CounselorAgentDecisionListResponse,
    CounselorAlertListResponse,
    CounselorAlertSchema,
)

router = APIRouter()


@router.get("/alerts", response_model=CounselorAlertListResponse)
async def list_counselor_alerts(
    is_seen: Optional[bool] = Query(None, description="Filter by seen status"),
    include_expired: bool = Query(False, description="Include expired alerts"),
    limit: int = Query(20, ge=1, le=100, description="Maximum results"),
    offset: int = Query(0, ge=0, description="Pagination offset"),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
) -> CounselorAlertListResponse:
    visibility_filter = _counselor_audience_filter(int(current_user.id))

    list_stmt = select(Alert).where(visibility_filter)
    if is_seen is not None:
        list_stmt = list_stmt.where(Alert.is_seen == is_seen)
    if not include_expired:
        list_stmt = list_stmt.where(
            or_(
                Alert.expires_at.is_(None),
                Alert.expires_at > datetime.utcnow(),
            )
        )

    list_stmt = list_stmt.order_by(Alert.created_at.desc()).offset(offset).limit(limit)
    alerts = (await db.execute(list_stmt)).scalars().all()

    total_stmt = select(func.count(Alert.id)).where(visibility_filter)
    if is_seen is not None:
        total_stmt = total_stmt.where(Alert.is_seen == is_seen)
    if not include_expired:
        total_stmt = total_stmt.where(
            or_(
                Alert.expires_at.is_(None),
                Alert.expires_at > datetime.utcnow(),
            )
        )
    total = int((await db.execute(total_stmt)).scalar() or 0)

    unread_stmt = select(func.count(Alert.id)).where(
        visibility_filter,
        Alert.is_seen.is_(False),
        or_(
            Alert.expires_at.is_(None),
            Alert.expires_at > datetime.utcnow(),
        ),
    )
    unread_count = int((await db.execute(unread_stmt)).scalar() or 0)

    return CounselorAlertListResponse(
        alerts=[
            CounselorAlertSchema(
                id=str(alert.id),
                alert_type=str(alert.alert_type),
                severity=str(alert.severity),
                title=alert.title,
                message=alert.message,
                link=alert.link,
                created_at=alert.created_at.isoformat(),
                expires_at=alert.expires_at.isoformat() if alert.expires_at else None,
                is_seen=bool(alert.is_seen),
                seen_at=alert.seen_at.isoformat() if alert.seen_at else None,
            )
            for alert in alerts
        ],
        total=total,
        unread_count=unread_count,
        limit=limit,
        offset=offset,
    )


@router.get("/alerts/stats/unread", response_model=dict)
async def get_counselor_unread_alert_stats(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
) -> dict:
    visibility_filter = _counselor_audience_filter(int(current_user.id))
    total_unread = int(
        (
            await db.execute(
                select(func.count(Alert.id)).where(
                    visibility_filter,
                    Alert.is_seen.is_(False),
                    or_(Alert.expires_at.is_(None), Alert.expires_at > datetime.utcnow()),
                )
            )
        ).scalar()
        or 0
    )

    critical_unread = int(
        (
            await db.execute(
                select(func.count(Alert.id)).where(
                    visibility_filter,
                    Alert.is_seen.is_(False),
                    Alert.severity == "critical",
                    or_(Alert.expires_at.is_(None), Alert.expires_at > datetime.utcnow()),
                )
            )
        ).scalar()
        or 0
    )
    high_unread = int(
        (
            await db.execute(
                select(func.count(Alert.id)).where(
                    visibility_filter,
                    Alert.is_seen.is_(False),
                    Alert.severity == "high",
                    or_(Alert.expires_at.is_(None), Alert.expires_at > datetime.utcnow()),
                )
            )
        ).scalar()
        or 0
    )

    return {
        "total_unread": total_unread,
        "critical_unread": critical_unread,
        "high_unread": high_unread,
        "requires_attention": critical_unread + high_unread,
    }


@router.put("/alerts/{alert_id}/seen", response_model=CounselorAlertSchema)
async def mark_counselor_alert_seen(
    alert_id: PyUUID,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
) -> CounselorAlertSchema:
    visibility_filter = _counselor_audience_filter(int(current_user.id))
    alert = (
        await db.execute(
            select(Alert).where(
                Alert.id == alert_id,
                visibility_filter,
            )
        )
    ).scalar_one_or_none()

    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    if not alert.is_seen:
        alert.is_seen = True
        alert.seen_at = datetime.utcnow()
        alert.seen_by = int(current_user.id)
        db.add(alert)
        await db.commit()
        await db.refresh(alert)

    return CounselorAlertSchema(
        id=str(alert.id),
        alert_type=str(alert.alert_type),
        severity=str(alert.severity),
        title=alert.title,
        message=alert.message,
        link=alert.link,
        created_at=alert.created_at.isoformat(),
        expires_at=alert.expires_at.isoformat() if alert.expires_at else None,
        is_seen=bool(alert.is_seen),
        seen_at=alert.seen_at.isoformat() if alert.seen_at else None,
    )


@router.get("/agent-decisions", response_model=CounselorAgentDecisionListResponse)
async def list_counselor_agent_decisions(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
) -> CounselorAgentDecisionListResponse:
    role = (current_user.role or "").strip().lower()

    stmt = select(AutopilotAction)

    if role != "admin":
        profile_query = select(CounselorProfile).where(
            CounselorProfile.user_id == current_user.id
        )
        profile = (await db.execute(profile_query)).scalar_one_or_none()
        if not profile:
            raise HTTPException(status_code=404, detail="Counselor profile not found")

        assigned_session_rows = (
            await db.execute(
                select(Case.session_id).where(
                    Case.assigned_to == str(profile.id), Case.session_id.is_not(None)
                )
            )
        ).scalars().all()
        session_ids = [session_id for session_id in assigned_session_rows if session_id]

        assigned_user_ids: set[int] = set()
        if session_ids:
            user_rows = (
                await db.execute(
                    select(Conversation.user_id).where(Conversation.session_id.in_(session_ids))
                )
            ).scalars().all()
            assigned_user_ids = {int(user_id) for user_id in user_rows if user_id is not None}

        if not assigned_user_ids:
            return CounselorAgentDecisionListResponse(items=[], total=0)

        user_id_texts = [str(user_id) for user_id in sorted(assigned_user_ids)]
        stmt = stmt.where(AutopilotAction.payload_json.op("->>")("user_id").in_(user_id_texts))

    count_stmt = select(func.count()).select_from(stmt.subquery())

    rows = (
        await db.execute(
            stmt.order_by(AutopilotAction.created_at.desc()).offset(skip).limit(limit)
        )
    ).scalars().all()
    total = int(await db.scalar(count_stmt) or 0)

    attestation_ids: set[int] = set()
    for row in rows:
        payload = row.payload_json or {}
        attestation_record_id = _to_int(payload.get("attestation_record_id"))
        if attestation_record_id is not None:
            attestation_ids.add(attestation_record_id)

    attestation_map: dict[int, AttestationRecord] = {}
    if attestation_ids:
        attestation_rows = (
            await db.execute(
                select(AttestationRecord).where(AttestationRecord.id.in_(attestation_ids))
            )
        ).scalars().all()
        attestation_map = {int(record.id): record for record in attestation_rows}

    items: list[CounselorAgentDecisionItem] = []
    for row in rows:
        payload = row.payload_json or {}
        attestation_record_id = _to_int(payload.get("attestation_record_id"))
        attestation_record = (
            attestation_map.get(attestation_record_id)
            if attestation_record_id is not None
            else None
        )
        attestation_tx_hash = None
        attestation_schema = None
        attestation_type = None
        attestation_decision = None
        attestation_feedback_redacted = None
        if attestation_record is not None:
            attestation_extra = attestation_record.extra_data or {}
            attestation_tx_hash = _to_str(attestation_extra.get("tx_hash"))
            attestation_schema = _to_str(attestation_extra.get("schema"))
            attestation_type = _to_str(attestation_extra.get("attestation_type"))
            attestation_decision = _to_str(attestation_extra.get("decision"))
            attestation_feedback_redacted = _to_str(attestation_extra.get("feedback_redacted"))

        items.append(
            CounselorAgentDecisionItem(
                id=int(row.id),
                action_type=row.action_type.value,
                policy_decision=(
                    row.policy_decision.value if row.policy_decision is not None else None
                ),
                risk_level=row.risk_level,
                status=row.status.value,
                created_at=row.created_at,
                executed_at=row.executed_at,
                user_id=_to_int(payload.get("user_id")),
                session_id=_to_str(payload.get("session_id")),
                intent=_to_str(payload.get("intent")),
                next_step=_to_str(payload.get("next_step")),
                agent_reasoning=_to_str(payload.get("reasoning")),
                chain_id=row.chain_id,
                tx_hash=row.tx_hash,
                explorer_tx_url=_build_explorer_url(row.chain_id, row.tx_hash),
                attestation_record_id=attestation_record_id,
                attestation_status=(
                    attestation_record.status.value if attestation_record else None
                ),
                attestation_last_error=(
                    attestation_record.last_error if attestation_record else None
                ),
                attestation_tx_hash=attestation_tx_hash,
                attestation_schema=attestation_schema,
                attestation_type=attestation_type,
                attestation_decision=attestation_decision,
                attestation_feedback_redacted=attestation_feedback_redacted,
            )
        )

    return CounselorAgentDecisionListResponse(items=items, total=total)
