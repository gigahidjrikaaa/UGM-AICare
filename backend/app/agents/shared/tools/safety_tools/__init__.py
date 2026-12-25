"""
Safety Tools - Risk Assessment and Crisis Management.

Provides tools for monitoring user safety, tracking risk levels,
and accessing crisis intervention resources.
"""
from __future__ import annotations

from .assessments import (
    check_risk_level,
    get_active_safety_cases,
    get_risk_assessment_history,
)
from .helpers import (
    CRISIS_RESOURCES,
    MAX_ASSESSMENTS,
    MAX_CASES,
    MAX_RESOURCES,
    STATIC_CRISIS_RESOURCES,
    _coerce_user_id_int,
    _to_user_hash_candidates,
)
from .resources_and_protocols import get_crisis_resources, get_escalation_protocol

__all__ = [
    "MAX_ASSESSMENTS",
    "MAX_CASES",
    "MAX_RESOURCES",
    "CRISIS_RESOURCES",
    "STATIC_CRISIS_RESOURCES",
    "_coerce_user_id_int",
    "_to_user_hash_candidates",
    "get_risk_assessment_history",
    "get_active_safety_cases",
    "get_crisis_resources",
    "check_risk_level",
    "get_escalation_protocol",
]
