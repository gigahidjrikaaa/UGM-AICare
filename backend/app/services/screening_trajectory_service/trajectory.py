"""Pure trajectory computation, risk-point mapping, and alert-cooldown checks."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Sequence, Tuple

from app.domains.mental_health.models import (
    ConversationRiskAssessment,
    FormalScreeningSubmission,
)

from .constants import (
    DELTA_THRESHOLD,
    RISK_LEVEL_VALUES,
    SLOPE_THRESHOLD_PER_WEEK,
)


def compute_trajectory(points: Sequence[Tuple[datetime, float]]) -> Dict[str, Any]:
    """Classify a risk-point series; pure.

    ``points`` are ``(timestamp, risk_value)`` pairs on any scale (the app uses
    0-4), oldest -> newest. Returns ``direction`` (``improving`` / ``stable`` /
    ``worsening``, or ``insufficient`` below ``MIN_POINTS``), plus the older-vs
    newer half-mean ``delta``, the least-squares ``slope_per_week``, and ``n``.
    """
    import app.services.screening_trajectory_service as _pkg

    ordered = sorted(points, key=lambda p: p[0])
    n = len(ordered)
    if n < _pkg.MIN_POINTS:
        return {"direction": "insufficient", "delta": 0.0, "slope_per_week": 0.0, "n": n}

    values = [value for _, value in ordered]
    times = [ts for ts, _ in ordered]
    half = n // 2
    older_mean = sum(values[:half]) / half
    newer_mean = sum(values[half:]) / (n - half)
    delta = newer_mean - older_mean

    t0 = times[0]
    xs = [max((ts - t0).total_seconds() / 86400.0, 0.0) / 7.0 for ts in times]
    mean_x = sum(xs) / n
    mean_y = sum(values) / n
    denominator = sum((x - mean_x) ** 2 for x in xs)
    slope = (
        sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, values)) / denominator
        if denominator > 0
        else 0.0
    )

    if delta >= DELTA_THRESHOLD or slope >= SLOPE_THRESHOLD_PER_WEEK:
        direction = "worsening"
    elif delta <= -DELTA_THRESHOLD or slope <= -SLOPE_THRESHOLD_PER_WEEK:
        direction = "improving"
    else:
        direction = "stable"

    return {
        "direction": direction,
        "delta": round(delta, 3),
        "slope_per_week": round(slope, 3),
        "n": n,
    }


def _assessment_points(
    rows: Sequence[ConversationRiskAssessment],
) -> List[Tuple[datetime, float]]:
    points: List[Tuple[datetime, float]] = []
    for row in rows:
        value = RISK_LEVEL_VALUES.get((row.overall_risk_level or "").lower())
        if value is None:
            continue
        created = row.created_at
        if created is None:
            continue
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        points.append((created, value))
    return points


def _submission_points(
    rows: Sequence[FormalScreeningSubmission],
) -> List[Tuple[datetime, float]]:
    points: List[Tuple[datetime, float]] = []
    for row in rows:
        if not row.max_score:
            continue
        created = row.created_at
        if created is None:
            continue
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        points.append((created, 4.0 * (row.total_score / row.max_score)))
    return points


def _has_recent_alert(trend_record: Optional[Dict[str, Any]]) -> bool:
    import app.services.screening_trajectory_service as _pkg

    if not trend_record:
        return False
    last_alerted = trend_record.get("last_alerted_at")
    if not last_alerted:
        return False
    try:
        alerted_at = datetime.fromisoformat(str(last_alerted))
    except ValueError:
        return False
    if alerted_at.tzinfo is None:
        alerted_at = alerted_at.replace(tzinfo=timezone.utc)
    return datetime.now(timezone.utc) - alerted_at < timedelta(days=_pkg.ALERT_COOLDOWN_DAYS)
