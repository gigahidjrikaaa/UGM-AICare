"""Result formatters for IA safety, escalation, sentiment, and latency queries."""
from __future__ import annotations

from collections.abc import Sequence
from datetime import datetime
from typing import Any, Dict

from sqlalchemy import Row

from app.agents.ia.schemas import IAQueryResponse


def _coerce_iso(value: Any) -> str:
    if hasattr(value, "isoformat"):
        return str(value.isoformat())
    return str(value)


def format_crisis_trend(
    rows: Sequence[Row[Any]], start: datetime, end: datetime
) -> IAQueryResponse:
    """Format crisis_trend query results.

    Expected columns: date, crisis_count, severity, unique_users_affected
    """
    series_data: Dict[str, int] = {}
    table = []
    for row in rows:
        date, crisis_count, severity, unique_users = row
        date_str = _coerce_iso(date)
        series_data[date_str] = series_data.get(date_str, 0) + crisis_count
        table.append({
            "date": date_str,
            "crisis_count": crisis_count,
            "severity": severity,
            "unique_users_affected": unique_users,
        })

    series = [[date, count] for date, count in sorted(series_data.items())]
    notes = [
        "Counts include cases marked high or critical severity.",
        f"Window: {start.isoformat()} → {end.isoformat()}.",
        "K-anonymity enforced: minimum 5 cases per group.",
    ]
    return IAQueryResponse(
        chart={"type": "line", "series": [{"name": "Crisis cases", "data": series}]},
        table=table,
        notes=notes,
    )


def format_fallback_reduction(
    rows: Sequence[Row[Any]], start: datetime, end: datetime
) -> IAQueryResponse:
    """Format fallback_reduction query results.

    Expected columns: date, total_conversations, escalated_to_human, handled_by_ai, ai_resolution_rate
    """
    _ = (start, end)
    total_conversations = 0
    total_escalations = 0
    table = []
    for row in rows:
        date, total, escalated, handled_by_ai, ai_resolution_rate = row
        table.append({
            "date": str(date),
            "total_conversations": total,
            "escalated_to_human": escalated,
            "handled_by_ai": handled_by_ai,
            "ai_resolution_rate": float(ai_resolution_rate),
        })
        total_conversations += total
        total_escalations += escalated

    avoidance = (
        round(((total_conversations - total_escalations) / total_conversations) * 100, 2)
        if total_conversations
        else 0.0
    )

    chart = {
        "type": "pie",
        "series": [
            {
                "name": "Routing",
                "data": [
                    ["AI-handled", total_conversations - total_escalations],
                    ["Human escalation", total_escalations],
                ],
            }
        ],
    }
    notes = [
        f"Automated resolution {avoidance}% across {total_conversations} conversations.",
        "AI-handled means no case escalation occurred.",
        "K-anonymity enforced: minimum 5 conversations per day.",
    ]
    return IAQueryResponse(chart=chart, table=table, notes=notes)


def format_sentiment_trends(
    rows: Sequence[Row[Any]], start: datetime, end: datetime
) -> IAQueryResponse:
    """Format sentiment_trends query results.

    Expected columns: date, avg_risk_score, low_risk_count, med_risk_count,
                      high_risk_count, critical_risk_count, total_assessments
    """
    _ = (start, end)
    table = []
    series_avg_risk = []
    series_high_critical = []

    for row in rows:
        date, avg_risk, low, med, high, critical, total = row
        date_str = str(date)

        table.append({
            "date": date_str,
            "avg_risk_score": float(avg_risk) if avg_risk else 0.0,
            "low_risk": low,
            "med_risk": med,
            "high_risk": high,
            "critical_risk": critical,
            "total": total,
        })

        series_avg_risk.append([date_str, float(avg_risk) if avg_risk else 0.0])
        series_high_critical.append([date_str, high + critical])

    series_avg_risk.sort(key=lambda x: x[0])
    series_high_critical.sort(key=lambda x: x[0])

    chart = {
        "type": "line",
        "series": [
            {"name": "Avg Risk Score (0-1)", "data": series_avg_risk},
            {"name": "High/Critical Cases", "data": series_high_critical},
        ],
    }

    notes = [
        "Risk Score acts as a proxy for negative sentiment (Higher = More Negative).",
        "High/Critical cases indicate severe distress.",
        "K-anonymity enforced: minimum 5 assessments per day.",
    ]
    return IAQueryResponse(chart=chart, table=table, notes=notes)


def format_intervention_latency(
    rows: Sequence[Row[Any]], start: datetime, end: datetime
) -> IAQueryResponse:
    """Format intervention_latency query results.

    Expected columns: date, avg_latency_seconds, sample_size
    """
    _ = (start, end)
    table = []
    series_latency = []

    for row in rows:
        date, latency, sample_size = row
        date_str = str(date)
        latency_val = float(latency) if latency else 0.0

        table.append({
            "date": date_str,
            "avg_latency_seconds": latency_val,
            "sample_size": sample_size,
        })

        series_latency.append([date_str, latency_val])

    series_latency.sort(key=lambda x: x[0])

    chart = {
        "type": "line",
        "series": [
            {"name": "Avg Latency (s)", "data": series_latency},
        ],
    }

    notes = [
        "Latency = Time between user message and agent risk assessment.",
        "Lower is better.",
        "K-anonymity enforced: minimum 5 assessments per day.",
    ]
    return IAQueryResponse(chart=chart, table=table, notes=notes)
