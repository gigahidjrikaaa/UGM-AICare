"""Shared timing helper for LangGraph execution endpoints."""
from __future__ import annotations

from typing import Any, Mapping


def compute_execution_time_ms(result: Mapping[str, Any]) -> float | None:
    """Calculate execution duration in milliseconds when both timestamps exist."""
    started_at = result.get("started_at")
    completed_at = result.get("completed_at")
    if started_at and completed_at:
        delta = completed_at - started_at
        return delta.total_seconds() * 1000
    return None
