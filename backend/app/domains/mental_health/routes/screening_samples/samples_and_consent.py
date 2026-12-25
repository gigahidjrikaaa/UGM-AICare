"""Screening samples, trajectory, self-report, insights, and consent endpoints."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.settings import settings
from app.database import get_async_db
from app.dependencies import get_current_active_user
from app.domains.mental_health.models import ScreeningDimensionSample
from app.models import User
from app.services.screening_trajectory_service import build_trajectory_series
from app.services.self_report_service import record_self_report

from .schemas import (
    ConsentRequest,
    ConsentResponse,
    DimensionSampleOut,
    InsightItem,
    InsightsResponse,
    PersonalizationConsentRequest,
    PersonalizationConsentResponse,
    SelfReportRequest,
    SelfReportResponse,
    TrajectoryResponse,
)

router = APIRouter()


@router.get("/samples", response_model=List[DimensionSampleOut])
async def get_my_screening_samples(
    dimension: Optional[str] = Query(None, description="Filter to a single dimension"),
    days: int = Query(90, ge=1, le=365, description="Trailing window in days"),
    limit: int = Query(500, ge=1, le=2000),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
) -> List[DimensionSampleOut]:
    """Return the authenticated user's longitudinal screening samples."""
    since = datetime.now(timezone.utc) - timedelta(days=days)
    stmt = (
        select(ScreeningDimensionSample)
        .where(ScreeningDimensionSample.user_id == current_user.id)
        .where(ScreeningDimensionSample.created_at >= since)
        .order_by(ScreeningDimensionSample.created_at.desc())
        .limit(limit)
    )
    if dimension:
        stmt = stmt.where(ScreeningDimensionSample.dimension == dimension)

    rows = (await db.execute(stmt)).scalars().all()
    return [
        DimensionSampleOut(
            dimension=row.dimension,
            current_score=row.current_score,
            protective_score=row.protective_score,
            net_score=row.net_score,
            instrument=row.instrument,
            normalized_score=row.normalized_score,
            source=row.source,
            created_at=row.created_at,
        )
        for row in rows
    ]


@router.get("/trajectory", response_model=TrajectoryResponse)
async def get_my_trajectory(
    days: int = Query(90, ge=14, le=180, description="Trailing window in days"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
) -> TrajectoryResponse:
    """The user's own wellbeing trajectory on a shared 0-4 scale."""
    return await build_trajectory_series(db, user_id=current_user.id, days=days)


@router.post("/self-report", response_model=SelfReportResponse)
async def submit_self_report(
    payload: SelfReportRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
) -> SelfReportResponse:
    """Record an opt-in PHQ-2 / GAD-2 self-report as screening samples."""
    if not settings.jitai_enabled:
        raise HTTPException(status_code=404, detail="Self-report is not enabled")

    try:
        result = await record_self_report(
            db, user_id=current_user.id, phq2=payload.phq2, gad2=payload.gad2
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    await db.commit()
    return SelfReportResponse(recorded=True, result=result)


@router.put("/self-report/consent", response_model=ConsentResponse)
async def set_self_report_consent(
    payload: ConsentRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
) -> ConsentResponse:
    """Grant/withdraw opt-in consent for the weekly self-report prompt."""
    if not settings.jitai_enabled:
        raise HTTPException(status_code=404, detail="Self-report is not enabled")

    from app.models import UserConsentLedger

    current_user.consent_self_report = payload.granted
    db.add(
        UserConsentLedger(
            user_id=current_user.id,
            consent_type="self_report",
            granted=payload.granted,
            consent_version="v1.0",
            consent_language="id",
            consent_method="screening_settings",
            timestamp=datetime.utcnow(),
        )
    )
    await db.commit()
    return ConsentResponse(consent_self_report=payload.granted)


@router.get("/insights", response_model=InsightsResponse)
async def get_my_insights(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
) -> InsightsResponse:
    """Return the user's own measured intervention outcomes."""
    from app.agents.tca.activities_catalog import get_activity_by_id
    from app.domains.mental_health.models import InterventionAssignment
    from app.services.adaptive_selection_service import activity_id_from_key
    from app.services.intervention_effectiveness_service import (
        AssignmentOutcome,
        build_user_insights,
    )

    rows = (
        await db.execute(
            select(InterventionAssignment).where(
                InterventionAssignment.user_id == current_user.id,
                InterventionAssignment.status == "measured",
            )
        )
    ).scalars().all()

    items = [
        AssignmentOutcome(row.intervention_key or "unknown", row.outcome_label, None)
        for row in rows
    ]

    enriched: List[InsightItem] = []
    for item in build_user_insights(items):
        activity_id = activity_id_from_key(item["intervention_key"])
        activity = get_activity_by_id(activity_id) if activity_id else None
        enriched.append(
            InsightItem(label=activity.name if activity else item["intervention_key"], **item)
        )

    return InsightsResponse(
        interventions=enriched,
        self_report_consent=bool(getattr(current_user, "consent_self_report", False)),
        personalization_consent=bool(getattr(current_user, "consent_personalization", False)),
    )


@router.put("/personalization/consent", response_model=PersonalizationConsentResponse)
async def set_personalization_consent(
    payload: PersonalizationConsentRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
) -> PersonalizationConsentResponse:
    """Grant/withdraw opt-in consent for personalized (adaptive) interventions."""
    if not settings.jitai_enabled:
        raise HTTPException(status_code=404, detail="Personalization is not enabled")

    from app.models import UserConsentLedger

    current_user.consent_personalization = payload.granted
    db.add(
        UserConsentLedger(
            user_id=current_user.id,
            consent_type="personalization",
            granted=payload.granted,
            consent_version="v1.0",
            consent_language="id",
            consent_method="screening_settings",
            timestamp=datetime.utcnow(),
        )
    )
    await db.commit()
    return PersonalizationConsentResponse(consent_personalization=payload.granted)
