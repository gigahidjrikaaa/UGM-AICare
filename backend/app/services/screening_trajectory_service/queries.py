"""Async queries and series projection for risk trajectory charts and scoring."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Tuple

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.models import (
    ConversationRiskAssessment,
    FormalScreeningSubmission,
)

from .constants import RISK_LEVEL_VALUES, WINDOW_DAYS


async def _collect_points(
    db: AsyncSession, user_id: int, since: datetime
) -> List[Tuple[datetime, float]]:
    import app.services.screening_trajectory_service as _pkg

    assessments = (
        await db.execute(
            select(ConversationRiskAssessment)
            .where(
                ConversationRiskAssessment.user_id == user_id,
                ConversationRiskAssessment.created_at >= since,
            )
            .order_by(ConversationRiskAssessment.created_at.asc())
        )
    ).scalars().all()

    submissions = (
        await db.execute(
            select(FormalScreeningSubmission)
            .where(
                FormalScreeningSubmission.user_id == user_id,
                FormalScreeningSubmission.created_at >= since,
            )
        )
    ).scalars().all()

    points = _pkg._assessment_points(assessments) + _pkg._submission_points(submissions)
    points.sort(key=lambda p: p[0])
    return points


async def build_trajectory_series(
    db: AsyncSession, *, user_id: int, days: int = WINDOW_DAYS
) -> Dict[str, Any]:
    """Per-point risk/screening time series plus the aggregate trajectory."""
    import app.services.screening_trajectory_service as _pkg

    since = datetime.now(timezone.utc) - timedelta(days=days)

    assessments = (
        await db.execute(
            select(ConversationRiskAssessment)
            .where(
                ConversationRiskAssessment.user_id == user_id,
                ConversationRiskAssessment.created_at >= since,
            )
            .order_by(ConversationRiskAssessment.created_at.asc())
        )
    ).scalars().all()

    submissions = (
        await db.execute(
            select(FormalScreeningSubmission)
            .where(
                FormalScreeningSubmission.user_id == user_id,
                FormalScreeningSubmission.created_at >= since,
            )
        )
    ).scalars().all()

    points: List[Dict[str, Any]] = []
    for row in assessments:
        level = (row.overall_risk_level or "").lower()
        value = RISK_LEVEL_VALUES.get(level)
        if value is None or row.created_at is None:
            continue
        created = row.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        points.append(
            {
                "date": created.isoformat(),
                "value": value,
                "kind": "conversation_risk",
                "label": level,
            }
        )

    for row in submissions:
        if not row.max_score or row.created_at is None:
            continue
        created = row.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        label = f"{row.instrument} {row.total_score}/{row.max_score}"
        if row.severity_label:
            label = f"{label} {row.severity_label}"
        points.append(
            {
                "date": created.isoformat(),
                "value": 4.0 * (row.total_score / row.max_score),
                "kind": "formal_screening",
                "label": label,
                "severity_band": row.severity_band,
                "instrument": row.instrument,
            }
        )

    points.sort(key=lambda p: p["date"])
    series = [(datetime.fromisoformat(p["date"]), p["value"]) for p in points]
    return {"points": points, "trajectory": _pkg.compute_trajectory(series)}
