"""Shared helpers and constants for case management tools."""
from __future__ import annotations

import hashlib
from typing import Optional

from app.domains.mental_health.models import CaseStatusEnum

MAX_CASES = 20


def _to_user_hash_candidates(user_id: str) -> list[str]:
    raw = str(user_id).strip()
    if not raw:
        return []
    candidates = {raw, f"user_{raw}"}
    candidates.add(hashlib.sha256(f"user_{raw}".encode()).hexdigest()[:16])
    return list(candidates)


def _normalize_case_status(status: Optional[str]) -> Optional[CaseStatusEnum]:
    if not status:
        return None
    normalized = str(status).strip().lower()
    alias_map = {
        "open": "new",
        "new": "new",
        "in_progress": "in_progress",
        "waiting": "waiting",
        "resolved": "resolved",
        "closed": "closed",
    }
    mapped = alias_map.get(normalized)
    if not mapped:
        return None
    try:
        return CaseStatusEnum(mapped)
    except ValueError:
        return None
