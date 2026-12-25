"""Result formatters for IA engagement, resource reuse, cost, coverage, and topics."""
from __future__ import annotations

from collections.abc import Sequence
from datetime import datetime
from typing import Any, Dict

from sqlalchemy import Row

from app.agents.ia.schemas import IAQueryResponse


def format_dropoffs(
    rows: Sequence[Row[Any]], start: datetime, end: datetime
) -> IAQueryResponse:
    """Format dropoffs query results.

    Expected columns: date, total_sessions, early_dropoffs, dropoff_percentage, avg_messages_per_conversation
    """
    _ = (start, end)
    if not rows:
        empty_chart = {"type": "bar", "series": [{"name": "Sessions", "data": []}]}
        return IAQueryResponse(
            chart=empty_chart,
            table=[],
            notes=["No conversations during this window."],
        )

    table = []
    total_sessions_sum = 0
    total_dropoffs_sum = 0
    for row in rows:
        date, total_sessions, early_dropoffs, dropoff_percentage, avg_messages = row
        table.append({
            "date": str(date),
            "total_sessions": total_sessions,
            "early_dropoffs": early_dropoffs,
            "dropoff_percentage": float(dropoff_percentage),
            "avg_messages_per_conversation": float(avg_messages),
        })
        total_sessions_sum += total_sessions
        total_dropoffs_sum += early_dropoffs

    completion_rate = (
        round(((total_sessions_sum - total_dropoffs_sum) / total_sessions_sum) * 100, 2)
        if total_sessions_sum
        else 0
    )

    chart = {
        "type": "bar",
        "series": [
            {
                "name": "Session completion",
                "data": [
                    ["Early dropoffs (≤2 messages)", total_dropoffs_sum],
                    ["Completed sessions (3+ messages)", total_sessions_sum - total_dropoffs_sum],
                ],
            }
        ],
    }
    notes = [
        "Drop-offs defined as conversations with two or fewer messages.",
        f"Completion rate {completion_rate}% across {total_sessions_sum} sessions.",
        "K-anonymity enforced: minimum 5 sessions per day.",
    ]
    return IAQueryResponse(chart=chart, table=table, notes=notes)


def format_resource_reuse(
    rows: Sequence[Row[Any]], start: datetime, end: datetime
) -> IAQueryResponse:
    """Format resource_reuse query results.

    Expected columns: date, total_plans_created, unique_users, plans_revisited, revisit_rate, avg_completion_percentage
    """
    _ = (start, end)
    table = []
    total_plans = 0
    total_revisited = 0
    for row in rows:
        date, plans_created, unique_users, plans_revisited, revisit_rate, avg_completion = row
        table.append({
            "date": str(date),
            "total_plans_created": plans_created,
            "unique_users": unique_users,
            "plans_revisited": plans_revisited,
            "revisit_rate": float(revisit_rate),
            "avg_completion_percentage": float(avg_completion) if avg_completion else 0.0,
        })
        total_plans += plans_created
        total_revisited += plans_revisited

    chart = {
        "type": "bar",
        "series": [
            {
                "name": "Intervention plans",
                "data": [[str(row[0]), row[1]] for row in rows[:10]],
            }
        ],
    }
    notes = [
        "High revisit rate indicates users returning to intervention resources.",
        f"Total: {total_plans} plans created, {total_revisited} revisited.",
        "K-anonymity enforced: minimum 5 plans per day.",
    ]
    return IAQueryResponse(chart=chart, table=table, notes=notes)


def format_cost_per_helpful(
    rows: Sequence[Row[Any]], start: datetime, end: datetime
) -> IAQueryResponse:
    """Format cost_per_helpful query results.

    Expected columns: date, total_assessments, avg_processing_time_ms, successful_interventions, success_rate_percentage
    """
    _ = (start, end)
    table = []
    total_assessments = 0
    total_successful = 0
    total_processing_time = 0
    for row in rows:
        date, assessments, avg_processing_time, successful, success_rate = row
        table.append({
            "date": str(date),
            "total_assessments": assessments,
            "avg_processing_time_ms": float(avg_processing_time) if avg_processing_time else 0.0,
            "successful_interventions": successful,
            "success_rate_percentage": float(success_rate),
        })
        total_assessments += assessments
        total_successful += successful
        total_processing_time += avg_processing_time if avg_processing_time else 0

    avg_processing_time = total_processing_time / len(rows) if rows else 0
    assumed_cost = 5.0
    cost_per_helpful = round((total_assessments * assumed_cost) / max(total_successful, 1), 2)

    chart = {
        "type": "gauge",
        "series": [{"name": "Cost/Helpful", "data": cost_per_helpful}],
    }
    notes = [
        "Cost uses a placeholder 5-unit assumption until billing integration ships.",
        "Successful intervention = low/moderate assessment followed by plan within 1 hour.",
        f"Avg processing time: {avg_processing_time:.2f}ms per assessment.",
        "K-anonymity enforced: minimum 5 assessments per day.",
    ]
    return IAQueryResponse(chart=chart, table=table, notes=notes)


def format_coverage_windows(
    rows: Sequence[Row[Any]], start: datetime, end: datetime
) -> IAQueryResponse:
    """Format coverage_windows query results.

    Expected columns: hour_of_day, day_of_week, conversation_count, unique_users,
                      avg_messages_per_conversation, high_risk_conversations
    """
    _ = (start, end)
    hour_data: Dict[int, int] = {}
    table = []
    for row in rows:
        hour, day_of_week, conversation_count, unique_users, avg_messages, high_risk = row
        hour_data[int(hour)] = hour_data.get(int(hour), 0) + conversation_count
        table.append({
            "hour_of_day": int(hour),
            "day_of_week": int(day_of_week),
            "conversation_count": conversation_count,
            "unique_users": unique_users,
            "avg_messages_per_conversation": float(avg_messages),
            "high_risk_conversations": high_risk,
        })

    chart = {
        "type": "bar",
        "series": [
            {
                "name": "Conversations",
                "data": [[f"{hour:02d}:00", count] for hour, count in sorted(hour_data.items())],
            }
        ],
    }
    notes = [
        "Identifies peak hours for user conversations across the requested range.",
        "Hour_of_day: 0-23 (24-hour format), day_of_week: 0=Sunday, 6=Saturday.",
        "K-anonymity enforced: minimum 5 conversations per hour/day group.",
    ]
    return IAQueryResponse(chart=chart, table=table, notes=notes)


def format_topic_analysis(
    rows: Sequence[Row[Any]], start: datetime, end: datetime
) -> IAQueryResponse:
    """Format topic_analysis query results.

    Expected columns: topic, frequency, unique_users
    """
    _ = (start, end)
    table = []
    for row in rows:
        topic, frequency, unique_users = row
        table.append({
            "topic": topic,
            "frequency": frequency,
            "unique_users": unique_users,
        })

    sorted_rows = sorted(rows, key=lambda x: x[1], reverse=True)
    top_10 = sorted_rows[:10]

    chart = {
        "type": "bar",
        "series": [
            {
                "name": "Topic Frequency",
                "data": [[row[0], row[1]] for row in top_10],
            }
        ],
    }

    notes = [
        "Topics extracted from 'concerns' field in risk assessments.",
        f"Showing top {len(top_10)} topics.",
        "K-anonymity enforced: minimum 5 occurrences per topic.",
    ]
    return IAQueryResponse(chart=chart, table=table, notes=notes)
