"""Validated Psychological Instrument Domains.

This package defines the specific domains assessed by each validated
psychological screening instrument used for covert mental health extraction.
"""
from __future__ import annotations

from .behavioral_academic import (
    ACADEMIC_STRESS_DOMAINS,
    AUDIT_DOMAINS,
    CSSRS_DOMAINS,
    PSQI_DOMAINS,
    RSES_DOMAINS,
    UCLA_LONELINESS_DOMAINS,
)
from .mood_anxiety import DASS21_STRESS_DOMAINS, GAD7_DOMAINS, PHQ9_DOMAINS
from .types import InstrumentDomain

__all__ = [
    "InstrumentDomain",
    "PHQ9_DOMAINS",
    "GAD7_DOMAINS",
    "DASS21_STRESS_DOMAINS",
    "PSQI_DOMAINS",
    "UCLA_LONELINESS_DOMAINS",
    "RSES_DOMAINS",
    "AUDIT_DOMAINS",
    "CSSRS_DOMAINS",
    "ACADEMIC_STRESS_DOMAINS",
]
