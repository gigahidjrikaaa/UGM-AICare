"""Pure timeframe parsing, quiet-hours calculation, and copy helpers."""
from __future__ import annotations

from datetime import datetime, time, timedelta, timezone
from typing import Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from app.domains.mental_health.models import InterventionPlanRecord

from .constants import (
    DEFAULT_TIMEFRAME,
    MAX_TIMEFRAME,
    _DEFAULT_TZ_NAME,
    _TIMEFRAME_RE,
    _UNIT_SECONDS,
)


def _user_timezone(tz_name: str | None):
    name = (tz_name or _DEFAULT_TZ_NAME).strip() or _DEFAULT_TZ_NAME
    try:
        return ZoneInfo(name)
    except (ZoneInfoNotFoundError, ValueError):
        if name == _DEFAULT_TZ_NAME:
            return timezone(timedelta(hours=7))  # WIB, no DST
        return timezone.utc


def parse_timeframe_id(timeframe: str | None) -> timedelta:
    """Parse an Indonesian human timeframe into a timedelta."""
    if not timeframe:
        return DEFAULT_TIMEFRAME
    text = str(timeframe).strip().lower()
    if not text:
        return DEFAULT_TIMEFRAME

    if text.startswith("lusa"):
        return timedelta(days=2)
    if "besok" in text:
        return timedelta(days=1)
    if "nanti" in text and "jam" not in text:
        return timedelta(hours=4)

    match = _TIMEFRAME_RE.search(text)
    if not match:
        return DEFAULT_TIMEFRAME
    value = int(match.group(1))
    unit = match.group(2).lower()
    delta = timedelta(seconds=value * _UNIT_SECONDS[unit])
    return min(delta, MAX_TIMEFRAME)


def _in_quiet_hours(now_local: datetime, start: time, end: time) -> bool:
    """True when *now_local*'s time-of-day is inside [start, end)."""
    if start == end:
        return False
    if start < end:
        return start <= now_local.time() < end
    return now_local.time() >= start or now_local.time() < end


def adjust_for_quiet_hours(
    due_at: datetime,
    *,
    quiet_start: Any | None,
    quiet_end: Any | None,
    tz_name: str | None = None,
) -> datetime:
    """Push *due_at* (tz-aware) out of the quiet-hours window."""
    import app.services.plan_followup_service as _pkg

    if quiet_start is None or quiet_end is None:
        return due_at
    if not isinstance(quiet_start, time) or not isinstance(quiet_end, time):
        return due_at
    start, end = quiet_start, quiet_end

    tz = _pkg._user_timezone(tz_name)
    local = due_at.astimezone(tz)
    if not _pkg._in_quiet_hours(local, start, end):
        return due_at

    candidate = local.replace(
        hour=end.hour, minute=end.minute, second=0, microsecond=0
    )
    if candidate <= local:
        candidate += timedelta(days=1)
    return candidate.astimezone(timezone.utc)


def _next_unfinished_step(plan: InterventionPlanRecord) -> str | None:
    """Best-effort title of the first unfinished step, or None."""
    plan_data = plan.plan_data or {}
    steps = plan_data.get("plan_steps") or []
    tracking = plan.completion_tracking or {}
    completed = tracking.get("completed_steps") or []
    completed_indices = {
        item if isinstance(item, int) else idx
        for idx, item in enumerate(completed)
    }
    for idx, step in enumerate(steps):
        if idx not in completed_indices and isinstance(step, dict):
            title = step.get("title")
            if title:
                return str(title)
    if steps and isinstance(steps[0], dict):
        return str(steps[0].get("title") or "langkah pertama")
    return None


def _build_followup_text(plan: InterventionPlanRecord) -> str:
    total = int(plan.total_steps or 0)
    done = int(plan.completed_steps or 0)
    title = (plan.plan_title or "rencana kamu").strip()
    if done >= total > 0:
        return (
            f"Hai! Rencana '{title}' kamu udah selesai semua ({done}/{total} langkah). "
            "Keren banget! Mau cerita gimana rasanya setelah menyelesaikannya?"
        )
    if total > 0:
        next_step = _next_unfinished_step(plan)
        if next_step:
            return (
                f"Hai! Beberapa hari lalu kita bikin rencana '{title}'. "
                f"Kamu udah selesai {done}/{total} langkah — langkah berikutnya: '{next_step}'. "
                "Mau lanjut bareng sekarang?"
            )
        return (
            f"Hai! Beberapa hari lalu kita bikin rencana '{title}' "
            f"({done}/{total} langkah selesai). Mau lanjut bareng sekarang?"
        )
    return (
        f"Hai! Beberapa hari lalu kita bikin rencana '{title}'. "
        "Gimana progressnya sejauh ini? Mau lanjut bareng sekarang?"
    )
