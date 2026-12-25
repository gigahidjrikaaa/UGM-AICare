"""Shared constants and helpers for conversation tools."""
from __future__ import annotations

from typing import Optional

MAX_MESSAGES = 50
MAX_CONVERSATIONS = 20
MAX_SEARCH_RESULTS = 20
MESSAGE_PREVIEW_LENGTH = 200


def _coerce_user_id(user_id: str) -> Optional[int]:
    try:
        return int(str(user_id).strip())
    except (TypeError, ValueError):
        return None
