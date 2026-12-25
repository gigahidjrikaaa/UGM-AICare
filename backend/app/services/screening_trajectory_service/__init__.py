"""Cross-conversation risk-trajectory detection (early-warning loop)."""
from __future__ import annotations

from .constants import (
    ALERT_COOLDOWN_DAYS,
    DELTA_THRESHOLD,
    MIN_POINTS,
    PROACTIVE_CAP_DAYS,
    RISK_LEVEL_VALUES,
    SLOPE_THRESHOLD_PER_WEEK,
    TRAJECTORY_CHECKIN_TEXT,
    WINDOW_DAYS,
)
from .detection import _send_proactive_checkin, detect_risk_trajectory_declines
from .queries import _collect_points, build_trajectory_series
from .trajectory import (
    _assessment_points,
    _has_recent_alert,
    _submission_points,
    compute_trajectory,
)

__all__ = [
    "ALERT_COOLDOWN_DAYS",
    "DELTA_THRESHOLD",
    "MIN_POINTS",
    "PROACTIVE_CAP_DAYS",
    "RISK_LEVEL_VALUES",
    "SLOPE_THRESHOLD_PER_WEEK",
    "TRAJECTORY_CHECKIN_TEXT",
    "WINDOW_DAYS",
    "_assessment_points",
    "_collect_points",
    "_has_recent_alert",
    "_send_proactive_checkin",
    "_submission_points",
    "build_trajectory_series",
    "compute_trajectory",
    "detect_risk_trajectory_declines",
]
