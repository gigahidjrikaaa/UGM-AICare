"""Shared helpers and constants for safety tools."""
from __future__ import annotations

import hashlib
from typing import Any, Dict, List, Optional

from app.core.crisis_resources import CRISIS_RESOURCES

MAX_ASSESSMENTS = 10
MAX_CASES = 5
MAX_RESOURCES = 10

STATIC_CRISIS_RESOURCES: List[Dict[str, Any]] = CRISIS_RESOURCES


def _coerce_user_id_int(user_id: str) -> Optional[int]:
    try:
        return int(str(user_id).strip())
    except (TypeError, ValueError):
        return None


def _to_user_hash_candidates(user_id: str) -> list[str]:
    raw = str(user_id).strip()
    if not raw:
        return []
    candidates = {raw, f"user_{raw}"}
    candidates.add(hashlib.sha256(f"user_{raw}".encode()).hexdigest()[:16])
    return list(candidates)
