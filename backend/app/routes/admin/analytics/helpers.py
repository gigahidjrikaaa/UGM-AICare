"""Helper functions for admin analytics calculations."""
from __future__ import annotations

import hashlib
from typing import Optional


def anonymize_user_id(user_id: int) -> str:
    """Convert user ID to anonymized hash for privacy."""
    return hashlib.sha256(f"user_{user_id}".encode()).hexdigest()[:16]


def calculate_engagement_score(
    total_plans: int,
    completed_plans: int,
    avg_completion: float,
    days_since_last: Optional[int],
) -> float:
    """Calculate user engagement score (0-100)."""
    score = 0.0

    score += min(total_plans * 10, 30)

    if total_plans > 0:
        completion_rate = completed_plans / total_plans
        score += completion_rate * 40

    score += (avg_completion / 100) * 20

    if days_since_last is not None:
        if days_since_last <= 1:
            score += 10
        elif days_since_last <= 7:
            score += 5
        elif days_since_last <= 30:
            score += 2

    return min(score, 100.0)
