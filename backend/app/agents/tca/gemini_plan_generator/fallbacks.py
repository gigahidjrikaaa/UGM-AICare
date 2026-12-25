"""JSON salvage, default resource cards, and static fallback plans for TCA."""
from __future__ import annotations

import json
import logging
import re
import sys
from types import ModuleType
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)


def _pkg() -> ModuleType:
    """Resolve the ``gemini_plan_generator`` package dynamically for monkeypatching."""
    return sys.modules[__package__]


def _repair_truncated_json(response_text: str, intent: str) -> Optional[Dict[str, Any]]:
    """Attempt to salvage valid plan_steps from a truncated JSON response."""
    pkg = _pkg()
    try:
        match = re.search(r'"plan_steps"\s*:\s*\[', response_text)
        if not match:
            return None

        start_pos = match.end() - 1
        end_pos = -1
        balance = 0
        in_string = False
        escape = False

        for i in range(start_pos, len(response_text)):
            char = response_text[i]
            if escape:
                escape = False
                continue
            if char == "\\":
                escape = True
                continue
            if char == '"':
                in_string = not in_string
                continue
            if not in_string:
                if char == "[":
                    balance += 1
                elif char == "]":
                    balance -= 1
                    if balance == 0:
                        end_pos = i + 1
                        break

        if end_pos != -1:
            plan_steps_str = response_text[start_pos:end_pos]
            try:
                plan_steps = json.loads(plan_steps_str)
                if isinstance(plan_steps, list) and len(plan_steps) > 0:
                    logger.info(
                        "✅ Successfully salvaged %s plan steps from truncated response",
                        len(plan_steps),
                    )
                    return {
                        "plan_steps": plan_steps,
                        "resource_cards": pkg._get_default_resources(intent),
                    }
            except json.JSONDecodeError:
                pass

        search_window = response_text[start_pos:]
        last_object_end = search_window.rfind("}")

        if last_object_end != -1:
            candidate_str = search_window[: last_object_end + 1] + "]"
            try:
                plan_steps = json.loads(candidate_str)
                if isinstance(plan_steps, list) and len(plan_steps) > 0:
                    logger.info(
                        "✅ Successfully salvaged %s plan steps (partial list) from truncated response",
                        len(plan_steps),
                    )
                    return {
                        "plan_steps": plan_steps,
                        "resource_cards": pkg._get_default_resources(intent),
                    }
            except json.JSONDecodeError:
                pass

        return None
    except Exception as e:
        logger.warning(f"Failed to repair truncated JSON: {e}")
        return None


def _get_default_resources(intent: str) -> List[Dict[str, Any]]:
    """Get default resource cards based on intent, including interactive activities."""
    from app.agents.tca.activities_catalog import get_recommended_activities
    from app.agents.tca.resources import get_default_resources

    resources: List[Dict[str, Any]] = []
    activities = get_recommended_activities(intent, max_activities=2)
    resources.extend(activities)

    resource_objs = list(get_default_resources(intent))
    for r in resource_objs:
        resources.append({
            "title": getattr(r, "title", getattr(r, "label", "Resource")),
            "description": getattr(r, "description", getattr(r, "summary", "")),
            "url": getattr(r, "url", None),
            "resource_type": "link",
        })

    return resources


def _get_fallback_plan(plan_type: str, intent: str) -> Dict[str, Any]:
    """Rencana statis cadangan saat Gemini gagal (berbahasa Indonesia)."""
    pkg = _pkg()
    default_resources = pkg._get_default_resources(intent)
    fallback_plans = {
        "calm_down": {
            "plan_steps": [
                {
                    "title": "Box breathing (napas kotak)",
                    "description": "Tarik napas 4 hitungan, tahan 4, hembuskan 4, tahan 4. Ulangi 4-5 kali",
                    "duration_min": 3,
                },
                {
                    "title": "Grounding 5-4-3-2-1",
                    "description": "Sebutkan 5 hal yang kamu lihat, 4 yang kamu dengar, 3 yang kamu rasa, 2 yang kamu cium, 1 yang kamu kecap",
                    "duration_min": 5,
                },
                {
                    "title": "Kata-kata pada diri sendiri",
                    "description": "Ucapkan dalam hati: 'Aku aman. Perasaan ini akan berlalu. Aku bisa melewatinya.'",
                    "duration_min": 2,
                },
            ],
            "resource_cards": default_resources,
            "next_check_in": {"timeframe": "1 jam", "method": "chat"},
        },
        "break_down_problem": {
            "plan_steps": [
                {
                    "title": "Definisikan masalah",
                    "description": "Tuliskan masalah utamamu dalam 1-2 kalimat",
                    "duration_min": 3,
                },
                {
                    "title": "Pecah menjadi bagian kecil",
                    "description": "Pecah menjadi 3-4 bagian kecil yang spesifik",
                    "duration_min": 5,
                },
                {
                    "title": "Tentukan prioritas",
                    "description": "Urutkan bagian-bagian itu dari yang paling mudah ke paling berat",
                    "duration_min": 2,
                },
                {
                    "title": "Langkah pertama",
                    "description": "Tulis satu aksi kecil untuk bagian termudah yang bisa kamu lakukan hari ini",
                    "duration_min": 3,
                },
            ],
            "resource_cards": default_resources,
            "next_check_in": {"timeframe": "Besok pagi", "method": "chat"},
        },
        "general_coping": {
            "plan_steps": [
                {
                    "title": "Perawatan diri",
                    "description": "Luangkan 10 menit untuk satu hal yang kamu nikmati - musik, teh, jalan santai",
                    "duration_min": 10,
                },
                {
                    "title": "Validasi diri",
                    "description": "Tulis: 'Tidak apa-apa merasa berat. Aku sudah melakukan yang terbaik.'",
                    "duration_min": 2,
                },
                {
                    "title": "Dukungan sosial",
                    "description": "Hubungi satu orang terpercaya hari ini - sekadar menyapa pun cukup",
                    "duration_min": 5,
                },
            ],
            "resource_cards": default_resources,
            "next_check_in": {"timeframe": "2 hari", "method": "chat"},
        },
        "cognitive_restructuring": {
            "plan_steps": [
                {
                    "title": "Ceritakan situasinya",
                    "description": "Ceritakan situasi yang mengganggumu dalam 2-3 kalimat",
                    "duration_min": 3,
                },
                {
                    "title": "Kenali pikirannya",
                    "description": "Pikiran otomatis apa yang muncul? Tulis persis seperti adanya",
                    "duration_min": 2,
                },
                {
                    "title": "Sebutkan emosinya",
                    "description": "Cemas, sedih, marah, frustrasi, malu?",
                    "duration_min": 2,
                },
                {
                    "title": "Periksa buktinya",
                    "description": "Tuliskan fakta yang mendukung DAN fakta yang bertentangan dengan pikiran itu",
                    "duration_min": 5,
                },
                {
                    "title": "Susun perspektif baru",
                    "description": "Bentuk pikiran yang lebih seimbang dengan mempertimbangkan semua bukti",
                    "duration_min": 4,
                },
                {
                    "title": "Evaluasi ulang",
                    "description": "Bagaimana perasaanmu sekarang? Nilai emosimu 0-10",
                    "duration_min": 2,
                },
            ],
            "resource_cards": default_resources,
            "next_check_in": {"timeframe": "Besok sore", "method": "chat"},
        },
        "behavioral_activation": {
            "plan_steps": [
                {
                    "title": "Pilih aktivitas",
                    "description": "Sebutkan satu aktivitas yang dulu kamu nikmati atau anggap bermakna",
                    "duration_min": 3,
                },
                {
                    "title": "Sederhanakan",
                    "description": "Pilih versi terkecilnya yang bisa kamu lakukan hari ini (maksimal 15 menit)",
                    "duration_min": 3,
                },
                {
                    "title": "Jadwalkan",
                    "description": "Tulis tepat kapan dan di mana kamu akan melakukannya hari ini",
                    "duration_min": 2,
                },
                {
                    "title": "Nilai mood awal",
                    "description": "Nilai mood kamu 1-10 sebelum memulai",
                    "duration_min": 1,
                },
                {
                    "title": "Lakukan",
                    "description": "Kerjakan aktivitas yang sudah kamu jadwalkan",
                    "duration_min": 15,
                },
                {
                    "title": "Nilai mood akhir",
                    "description": "Nilai mood kamu 1-10 lagi. Amati perubahan apa pun",
                    "duration_min": 2,
                },
            ],
            "resource_cards": default_resources,
            "next_check_in": {"timeframe": "Nanti malam", "method": "chat"},
        },
    }

    return fallback_plans.get(plan_type, fallback_plans["general_coping"])
