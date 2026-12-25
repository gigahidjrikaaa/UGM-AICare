"""Pure and query aggregation helpers for Insights Analytics reports."""
from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.models import TriageAssessment

from .constants import K_ANONYMITY_THRESHOLD


def parse_risk_factor(factor: str) -> str | None:
    """Parse risk factor string to extract topic."""
    if factor.startswith("pii::"):
        parts = factor.split(":")
        if len(parts) >= 3:
            return parts[2]
    if factor and not factor.startswith("pii::"):
        return factor.lower()
    return None


def calculate_severity_distribution(
    assessments: list[TriageAssessment],
) -> dict[str, int]:
    """Calculate distribution of severity levels across triage assessments."""
    distribution: dict[str, int] = {
        "low": 0,
        "medium": 0,
        "high": 0,
        "critical": 0,
    }
    for assessment in assessments:
        level = (assessment.severity_level or "low").lower()
        if level in distribution:
            distribution[level] += 1
        else:
            distribution["low"] += 1
    return distribution


def extract_trending_topics(
    assessments: list[TriageAssessment],
) -> list[dict[str, Any]]:
    """Extract top 10 trending topics from assessment risk factors."""
    topic_counts: dict[str, int] = {}
    for assessment in assessments:
        if not assessment.risk_factors:
            continue
        factors = assessment.risk_factors
        if isinstance(factors, list):
            for factor in factors:
                if isinstance(factor, str):
                    topic = parse_risk_factor(factor)
                    if topic:
                        topic_counts[topic] = topic_counts.get(topic, 0) + 1

    sorted_topics = sorted(topic_counts.items(), key=lambda x: x[1], reverse=True)
    return [{"topic": topic, "count": count} for topic, count in sorted_topics[:10]]


async def calculate_sentiment_trend(
    db: AsyncSession,
    period_start: datetime,
    period_end: datetime,
) -> dict[str, Any]:
    """Calculate k-anonymous sentiment trend over the given period."""
    stmt = (
        select(func.avg(TriageAssessment.risk_score).label("avg_risk"))
        .where(
            TriageAssessment.created_at >= period_start,
            TriageAssessment.created_at <= period_end,
        )
        .having(func.count(TriageAssessment.id) >= K_ANONYMITY_THRESHOLD)
    )
    result = await db.execute(stmt)
    avg_risk = result.scalar()

    if avg_risk is None:
        return {
            "avg_sentiment": 0.0,
            "avg_risk": 0.0,
            "period_start": period_start.isoformat(),
            "period_end": period_end.isoformat(),
            "note": "Insufficient data for k-anonymity or no records.",
        }

    avg_sentiment = 1.0 - float(avg_risk)
    return {
        "avg_sentiment": round(avg_sentiment, 4),
        "avg_risk": round(float(avg_risk), 4),
        "period_start": period_start.isoformat(),
        "period_end": period_end.isoformat(),
    }


def generate_template_summary(
    total_count: int,
    high_risk_count: int,
    trending_topics: list[dict[str, Any]],
    sentiment_data: dict[str, Any],
) -> str:
    """Generate human-readable fallback summary text."""
    high_risk_pct = (high_risk_count / total_count * 100) if total_count > 0 else 0
    top_topics = ", ".join([t["topic"] for t in trending_topics[:3]]) if trending_topics else "none"
    avg_sentiment = sentiment_data.get("avg_sentiment", 0.0)
    sentiment_label = (
        "positive"
        if avg_sentiment >= 0.7
        else "neutral"
        if avg_sentiment >= 0.4
        else "concerning"
    )
    return (
        f"Weekly report: {total_count} assessments, "
        f"{high_risk_count} ({high_risk_pct:.1f}%) high/critical risk. "
        f"Top topics: {top_topics}. "
        f"Overall sentiment: {sentiment_label} ({avg_sentiment:.2f})."
    )
