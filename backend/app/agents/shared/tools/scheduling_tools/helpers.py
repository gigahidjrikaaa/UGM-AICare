"""Schedule normalization, time parsing, and language matching helpers."""
from __future__ import annotations

from datetime import date, datetime, time, timedelta
from typing import Any, Dict, List, Optional

_WEEKDAY_NAMES = {
    0: "monday",
    1: "tuesday",
    2: "wednesday",
    3: "thursday",
    4: "friday",
    5: "saturday",
    6: "sunday",
}


def _parse_time_value(value: Any) -> Optional[time]:
    if not isinstance(value, str):
        return None
    raw = value.strip()
    if not raw:
        return None
    candidates = ["%H:%M", "%H:%M:%S"]
    for fmt in candidates:
        try:
            return datetime.strptime(raw, fmt).time()
        except ValueError:
            continue
    return None


def _normalize_schedule_entries(schedule: Any) -> List[Dict[str, Any]]:
    if not isinstance(schedule, list):
        return []
    normalized: List[Dict[str, Any]] = []
    for item in schedule:
        if not isinstance(item, dict):
            continue
        day_value = str(item.get("day") or "").strip().lower()
        start_value = _parse_time_value(item.get("start_time"))
        end_value = _parse_time_value(item.get("end_time"))
        if day_value not in set(_WEEKDAY_NAMES.values()):
            continue
        if start_value is None or end_value is None or end_value <= start_value:
            continue
        if item.get("is_available") is False:
            continue
        normalized.append(
            {
                "day": day_value,
                "start_time": start_value,
                "end_time": end_value,
            }
        )
    return normalized


def _build_upcoming_slot_windows(
    schedule_entries: List[Dict[str, Any]],
    *,
    start_date: date,
    days_ahead: int,
) -> List[tuple[datetime, datetime]]:
    windows: List[tuple[datetime, datetime]] = []
    if days_ahead <= 0:
        return windows

    for offset in range(days_ahead):
        current_date = start_date + timedelta(days=offset)
        weekday_name = _WEEKDAY_NAMES[current_date.weekday()]
        for entry in schedule_entries:
            if entry["day"] != weekday_name:
                continue
            start_dt = datetime.combine(current_date, entry["start_time"])
            end_dt = datetime.combine(current_date, entry["end_time"])
            if end_dt <= start_dt:
                continue
            windows.append((start_dt, end_dt))

    windows.sort(key=lambda item: item[0])
    return windows


def _windows_conflict(window: tuple[datetime, datetime], appointment_dt: datetime) -> bool:
    start_dt, end_dt = window
    return start_dt <= appointment_dt < end_dt


def _matches_preferred_language(
    counselor_languages: Any,
    preferred_language: Optional[str],
) -> bool:
    """Return True when counselor_languages includes preferred_language.

    Handles JSON/list/string payloads safely without DB-specific casts.
    """
    if not preferred_language:
        return True

    needle = preferred_language.strip().lower()
    if not needle:
        return True

    if counselor_languages is None:
        return False

    if isinstance(counselor_languages, str):
        return needle in counselor_languages.lower()

    if isinstance(counselor_languages, list):
        return any(needle in str(item).lower() for item in counselor_languages)

    if isinstance(counselor_languages, dict):
        values = " ".join(str(value) for value in counselor_languages.values())
        return needle in values.lower()

    return needle in str(counselor_languages).lower()
