"""Column strategies and per-query differential privacy plans."""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Any, Callable


class ColumnStrategy(str, Enum):
    """How a numeric column in a query result row is privatized."""

    #: Group key or label (date, severity, topic, hour, ...). Released as-is.
    PASSTHROUGH = "passthrough"
    #: COUNT / COUNT(DISTINCT): sensitivity 1, Laplace noise, clamp >= 0.
    COUNT = "count"
    #: AVG over a group: released as noisy_sum / noisy_count where the raw
    #: mean is rescaled by the (noised) group cardinality column.
    BOUNDED_MEAN = "bounded_mean"
    #: Deterministic function of other (already-noised) columns. Post-
    #: processing of DP outputs: no extra budget, keeps rows self-consistent.
    DERIVED = "derived"


@dataclass(frozen=True)
class ColumnPlan:
    """Privatization plan for a single column (by positional index)."""

    index: int
    name: str
    strategy: ColumnStrategy
    # BOUNDED_MEAN only: upper clamp bound U for a single record's value.
    upper_bound: float = 0.0
    # BOUNDED_MEAN only: index of the column holding the group cardinality
    # (the COUNT the mean is taken over). Must be a COUNT column, i.e. an
    # index that appears earlier in the same plan.
    cardinality_index: int = -1
    # DERIVED only: callable receiving the list of already-privatized values.
    derive: Callable[[list[Any]], Any] | None = None


@dataclass(frozen=True)
class QueryDPPlan:
    """Privatization plan for one allow-listed query."""

    question_id: str
    columns: tuple[ColumnPlan, ...]

    @property
    def noise_draws_per_row(self) -> int:
        """Number of Laplace draws per row (count + bounded-mean sum + count)."""
        draws = 0
        for col in self.columns:
            if col.strategy == ColumnStrategy.COUNT:
                draws += 1
            elif col.strategy == ColumnStrategy.BOUNDED_MEAN:
                draws += 2  # one for the clamped sum, one for the count
        return draws


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def _ratio_percent(numerator: float, denominator: float) -> float:
    """Percentage of two noised counts, clamped to [0, 100] and rounded 2dp."""
    if denominator <= 0:
        return 0.0
    return round(_clamp(numerator / denominator * 100.0, 0.0, 100.0), 2)


# ---------------------------------------------------------------------------
# Per-query plans. Column indices MUST match the SELECT order in
# app.agents.ia.queries.ALLOWED_QUERIES.
# ---------------------------------------------------------------------------
QUERY_DP_PLANS: dict[str, QueryDPPlan] = {
    "crisis_trend": QueryDPPlan(
        "crisis_trend",
        (
            ColumnPlan(0, "date", ColumnStrategy.PASSTHROUGH),
            ColumnPlan(1, "crisis_count", ColumnStrategy.COUNT),
            ColumnPlan(2, "severity", ColumnStrategy.PASSTHROUGH),
            ColumnPlan(3, "unique_users_affected", ColumnStrategy.COUNT),
        ),
    ),
    "dropoffs": QueryDPPlan(
        "dropoffs",
        (
            ColumnPlan(0, "date", ColumnStrategy.PASSTHROUGH),
            ColumnPlan(1, "total_sessions", ColumnStrategy.COUNT),
            ColumnPlan(2, "early_dropoffs", ColumnStrategy.COUNT),
            ColumnPlan(
                3,
                "dropoff_percentage",
                ColumnStrategy.DERIVED,
                derive=lambda v: _ratio_percent(v[2], v[1]),
            ),
            ColumnPlan(
                4,
                "avg_messages_per_conversation",
                ColumnStrategy.BOUNDED_MEAN,
                upper_bound=500.0,
                cardinality_index=1,
            ),
        ),
    ),
    "resource_reuse": QueryDPPlan(
        "resource_reuse",
        (
            ColumnPlan(0, "date", ColumnStrategy.PASSTHROUGH),
            ColumnPlan(1, "total_plans_created", ColumnStrategy.COUNT),
            ColumnPlan(2, "unique_users", ColumnStrategy.COUNT),
            ColumnPlan(3, "plans_revisited", ColumnStrategy.COUNT),
            ColumnPlan(
                4,
                "revisit_rate",
                ColumnStrategy.DERIVED,
                derive=lambda v: _ratio_percent(v[3], v[1]),
            ),
            ColumnPlan(
                5,
                "avg_completion_percentage",
                ColumnStrategy.BOUNDED_MEAN,
                upper_bound=100.0,
                cardinality_index=1,
            ),
        ),
    ),
    "fallback_reduction": QueryDPPlan(
        "fallback_reduction",
        (
            ColumnPlan(0, "date", ColumnStrategy.PASSTHROUGH),
            ColumnPlan(1, "total_conversations", ColumnStrategy.COUNT),
            ColumnPlan(2, "escalated_to_human", ColumnStrategy.COUNT),
            ColumnPlan(
                3,
                "handled_by_ai",
                ColumnStrategy.DERIVED,
                derive=lambda v: max(0, round(v[1] - v[2])),
            ),
            ColumnPlan(
                4,
                "ai_resolution_rate",
                ColumnStrategy.DERIVED,
                derive=lambda v: _ratio_percent(max(0, v[1] - v[2]), v[1]),
            ),
        ),
    ),
    "cost_per_helpful": QueryDPPlan(
        "cost_per_helpful",
        (
            ColumnPlan(0, "date", ColumnStrategy.PASSTHROUGH),
            ColumnPlan(1, "total_assessments", ColumnStrategy.COUNT),
            ColumnPlan(
                2,
                "avg_processing_time_ms",
                ColumnStrategy.BOUNDED_MEAN,
                upper_bound=60000.0,
                cardinality_index=1,
            ),
            ColumnPlan(3, "successful_interventions", ColumnStrategy.COUNT),
            ColumnPlan(
                4,
                "success_rate_percentage",
                ColumnStrategy.DERIVED,
                derive=lambda v: _ratio_percent(v[3], v[1]),
            ),
        ),
    ),
    "coverage_windows": QueryDPPlan(
        "coverage_windows",
        (
            ColumnPlan(0, "hour_of_day", ColumnStrategy.PASSTHROUGH),
            ColumnPlan(1, "day_of_week", ColumnStrategy.PASSTHROUGH),
            ColumnPlan(2, "conversation_count", ColumnStrategy.COUNT),
            ColumnPlan(3, "unique_users", ColumnStrategy.COUNT),
            ColumnPlan(
                4,
                "avg_messages_per_conversation",
                ColumnStrategy.BOUNDED_MEAN,
                upper_bound=500.0,
                cardinality_index=2,
            ),
            ColumnPlan(5, "high_risk_conversations", ColumnStrategy.COUNT),
        ),
    ),
    "topic_analysis": QueryDPPlan(
        "topic_analysis",
        (
            ColumnPlan(0, "topic", ColumnStrategy.PASSTHROUGH),
            ColumnPlan(1, "frequency", ColumnStrategy.COUNT),
            ColumnPlan(2, "unique_users", ColumnStrategy.COUNT),
        ),
    ),
    "sentiment_trends": QueryDPPlan(
        "sentiment_trends",
        (
            ColumnPlan(0, "date", ColumnStrategy.PASSTHROUGH),
            ColumnPlan(
                1,
                "avg_risk_score",
                ColumnStrategy.BOUNDED_MEAN,
                upper_bound=1.0,
                cardinality_index=6,
            ),
            ColumnPlan(2, "low_risk_count", ColumnStrategy.COUNT),
            ColumnPlan(3, "med_risk_count", ColumnStrategy.COUNT),
            ColumnPlan(4, "high_risk_count", ColumnStrategy.COUNT),
            ColumnPlan(5, "critical_risk_count", ColumnStrategy.COUNT),
            ColumnPlan(6, "total_assessments", ColumnStrategy.COUNT),
        ),
    ),
    "intervention_latency": QueryDPPlan(
        "intervention_latency",
        (
            ColumnPlan(0, "date", ColumnStrategy.PASSTHROUGH),
            ColumnPlan(
                1,
                "avg_latency_seconds",
                ColumnStrategy.BOUNDED_MEAN,
                upper_bound=3600.0,
                cardinality_index=2,
            ),
            ColumnPlan(2, "sample_size", ColumnStrategy.COUNT),
        ),
    ),
    "intervention_effectiveness": QueryDPPlan(
        "intervention_effectiveness",
        (
            ColumnPlan(0, "intervention_key", ColumnStrategy.PASSTHROUGH),
            ColumnPlan(1, "n", ColumnStrategy.COUNT),
            ColumnPlan(2, "improved_count", ColumnStrategy.COUNT),
            ColumnPlan(3, "worsened_count", ColumnStrategy.COUNT),
            ColumnPlan(
                4,
                "unchanged_count",
                ColumnStrategy.DERIVED,
                derive=lambda v: max(0, round(v[1] - v[2] - v[3])),
            ),
            ColumnPlan(5, "mcid_met_count", ColumnStrategy.COUNT),
            ColumnPlan(
                6,
                "improvement_rate",
                ColumnStrategy.DERIVED,
                derive=lambda v: _ratio_percent(v[2], v[1]),
            ),
            ColumnPlan(
                7,
                "worsening_rate",
                ColumnStrategy.DERIVED,
                derive=lambda v: _ratio_percent(v[3], v[1]),
            ),
            ColumnPlan(
                8,
                "mcid_rate",
                ColumnStrategy.DERIVED,
                derive=lambda v: _ratio_percent(v[5], v[1]),
            ),
            ColumnPlan(
                9,
                "mean_improvement_magnitude",
                ColumnStrategy.BOUNDED_MEAN,
                upper_bound=1.0,
                cardinality_index=1,
            ),
        ),
    ),
}
