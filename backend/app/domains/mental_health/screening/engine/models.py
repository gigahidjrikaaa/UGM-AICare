"""Data models for covert mental health screening extraction and profiles."""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field

from .constants import (
    DIMENSION_SCORING_THRESHOLDS,
    IndicatorSeverity,
    ScreeningDimension,
)


@dataclass
class ExtractionResult:
    """Result of extracting indicators from a conversation."""

    indicators_found: List[Dict[str, Any]] = field(default_factory=list)
    dimension_updates: Dict[str, float] = field(default_factory=dict)
    protective_updates: Dict[str, float] = field(default_factory=dict)
    crisis_detected: bool = False
    confidence: float = 0.0


class DimensionScore(BaseModel):
    """Score for a single screening dimension."""

    dimension: ScreeningDimension
    current_score: float = Field(default=0.0, ge=0.0, le=1.0)
    protective_score: float = Field(default=0.0, ge=0.0, le=1.0)
    indicator_count: int = 0
    last_indicators: List[str] = Field(default_factory=list)
    last_updated: datetime = Field(default_factory=datetime.utcnow)
    trend: str = "stable"

    instrument: str = ""
    severity_label: str = "none"


class ScreeningProfile(BaseModel):
    """Accumulated screening profile from conversation analysis."""

    user_id: int
    created_at: datetime = Field(default_factory=datetime.utcnow)
    last_analyzed: datetime = Field(default_factory=datetime.utcnow)
    total_messages_analyzed: int = 0
    total_sessions_analyzed: int = 0

    dimension_scores: Dict[str, DimensionScore] = Field(default_factory=dict)

    overall_risk_level: IndicatorSeverity = IndicatorSeverity.NONE
    risk_trajectory: str = "stable"

    requires_attention: bool = False
    last_intervention_suggested: Optional[datetime] = None
    intervention_history: List[Dict[str, Any]] = Field(default_factory=list)

    primary_concerns: List[str] = Field(default_factory=list)
    protective_factors: List[str] = Field(default_factory=list)

    def get_severity(self) -> IndicatorSeverity:
        """Calculate overall severity from dimension scores."""
        if not self.dimension_scores:
            return IndicatorSeverity.NONE

        crisis_score = self.dimension_scores.get(ScreeningDimension.CRISIS.value)
        if crisis_score and crisis_score.current_score > 0.3:
            return IndicatorSeverity.CRITICAL

        weights = {
            ScreeningDimension.CRISIS.value: 3.0,
            ScreeningDimension.DEPRESSION.value: 2.0,
            ScreeningDimension.ANXIETY.value: 1.5,
            ScreeningDimension.SELF_WORTH.value: 1.5,
            ScreeningDimension.STRESS.value: 1.0,
            ScreeningDimension.SLEEP.value: 1.0,
            ScreeningDimension.SOCIAL.value: 1.0,
            ScreeningDimension.ACADEMIC.value: 0.8,
            ScreeningDimension.SUBSTANCE.value: 1.2,
        }

        total_weighted = 0.0
        total_weight = 0.0

        for dim_key, score in self.dimension_scores.items():
            weight = weights.get(dim_key, 1.0)
            net_score = max(0, score.current_score - score.protective_score * 0.5)
            total_weighted += net_score * weight
            total_weight += weight

        if total_weight == 0:
            return IndicatorSeverity.NONE

        avg_score = total_weighted / total_weight

        if avg_score >= 0.7:
            return IndicatorSeverity.SEVERE
        elif avg_score >= 0.5:
            return IndicatorSeverity.MODERATE
        elif avg_score >= 0.25:
            return IndicatorSeverity.MILD
        else:
            return IndicatorSeverity.NONE

    def get_severity_label(self, dimension: str, score: float) -> str:
        """Get severity label based on instrument-specific thresholds."""
        thresholds = DIMENSION_SCORING_THRESHOLDS.get(dimension, {})

        if score >= thresholds.get("critical", 0.85):
            return "critical"
        elif score >= thresholds.get("severe", 0.70):
            return "severe"
        elif score >= thresholds.get("moderate", 0.50):
            return "moderate"
        elif score >= thresholds.get("mild", 0.25):
            return "mild"
        return "none"
