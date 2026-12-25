"""Constants and patterns for plan follow-up scheduling and delivery."""
from __future__ import annotations

import re
from datetime import timedelta

RECENT_ACTIVITY_WINDOW = timedelta(hours=24)
FREQUENCY_CAP_WINDOW = timedelta(hours=48)
DEFAULT_TIMEFRAME = timedelta(days=3)
MAX_TIMEFRAME = timedelta(days=30)

_DEFAULT_TZ_NAME = "Asia/Jakarta"

_UNIT_SECONDS: dict[str, int] = {
    "detik": 1,
    "menit": 60,
    "jam": 3600,
    "hari": 86400,
    "minggu": 604800,
    "bulan": 2592000,  # 30 days; plans never promise more
}

_TIMEFRAME_RE = re.compile(r"(\d+)\s*(detik|menit|jam|hari|minggu|bulan)", re.IGNORECASE)
