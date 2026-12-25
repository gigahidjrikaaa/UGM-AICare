"""Intent-based tool selection and gating helpers for Aika tool calling."""
from __future__ import annotations

import re
from typing import Any, Callable, Dict, List, Optional

StreamCallback = Callable[[str], Any]

MAX_TOOL_ITERATIONS = 5
DEFAULT_TOOL_TIMEOUT = 30  # seconds


def _latest_user_message(history: List[Dict[str, str]]) -> str:
    for msg in reversed(history):
        if msg.get("role") == "user" and msg.get("content"):
            return str(msg.get("content") or "")
    return ""


def _select_tool_subset_from_message(message: str) -> Optional[set[str]]:
    """Return a narrowed tool set for obvious intents to reduce latency.

    Returns None when intent is ambiguous, so full toolset remains available.
    """
    text = re.sub(r"\s+", " ", (message or "").strip().lower())
    if not text:
        return None

    profile_keywords = (
        "profil", "profile", "siapa aku", "tentang aku", "data aku", "info aku",
        "nama aku", "umur", "fakultas", "jurusan", "tahun studi",
    )
    appointment_keywords = (
        "appointment", "jadwal", "booking", "book", "counselor", "psikolog",
        "reschedule", "cancel",
    )
    journal_keywords = (
        "jurnal", "journal", "catatan", "diary", "refleksi", "mood",
    )
    intervention_keywords = (
        "intervensi", "intervention", "coping", "rencana", "plan", "progress",
    )
    knowledge_keywords = (
        "apa itu", "penjelasan", "teknik", "cara coping", "edukasi",
        "relaksasi", "gmc", "hpu", "layanan konseling", "hotline",
        "nomor darurat", "bantuan darurat",
    )

    if any(keyword in text for keyword in knowledge_keywords):
        return {
            "get_mental_health_resources",
            "get_crisis_resources",
        }

    if any(keyword in text for keyword in profile_keywords):
        return {
            "get_user_profile",
            "get_user_preferences",
            "get_user_consent_status",
            "update_user_profile",
        }

    if any(keyword in text for keyword in appointment_keywords):
        return {
            "get_available_counselors",
            "suggest_appointment_times",
            "book_appointment",
            "reschedule_appointment",
            "cancel_appointment",
            "get_user_profile",
        }

    if any(keyword in text for keyword in journal_keywords):
        return {
            "get_journal_entries",
            "get_activity_streak",
            "get_user_profile",
        }

    if any(keyword in text for keyword in intervention_keywords):
        return {
            "get_intervention_plan_progress",
            "get_user_intervention_plan_progress",
            "create_intervention_plan",
            "get_user_profile",
        }

    return None


def _should_use_tools(message: str, user_role: Optional[str]) -> bool:
    """Conservative gate to avoid unnecessary tool calls.

    Tools are only enabled for account-specific, historical, or transactional intents.
    """
    text = re.sub(r"\s+", " ", (message or "").strip().lower())
    if not text:
        return False

    role = (user_role or "user").strip().lower()
    common_triggers = (
        "profil", "profile", "siapa aku", "data aku", "riwayat",
        "jurnal", "journal", "progress", "rencana", "intervensi",
        "appointment", "jadwal", "booking", "book", "counselor", "psikolog",
        "cancel", "reschedule",
    )

    if any(trigger in text for trigger in common_triggers):
        return True

    from app.core.role_utils import ALLOWED_PRIVILEGED_ROLES, normalize_role

    if normalize_role(role) in ALLOWED_PRIVILEGED_ROLES:
        privileged_triggers = (
            "case", "kasus", "trend", "analytics", "statistik", "conversation stats",
            "risk", "risiko", "escalation", "eskalasi",
        )
        if any(trigger in text for trigger in privileged_triggers):
            return True

    return False
