"""Formatting helpers, agent labels, reasoning builder, and replay chunker."""
from __future__ import annotations

import asyncio
from datetime import datetime
from typing import Any, AsyncGenerator, Dict

AGENT_STATUS_MESSAGES = {
    "aika_decision": "🤔 Aika sedang menganalisis permintaanmu...",
    "parallel_crisis": "🚨 Menangani situasi darurat dan menyusun dukungan...",
    "execute_tca": "🤝 Menyusun rencana dukungan...",
    "execute_cma": "🚨 Mengatur jadwal dan dokumentasi...",
    "execute_ia": "📊 Menyusun analisis data...",
    "synthesize": "✨ Menyusun respons akhir...",
}

AGENT_NAMES = {
    "STA": {"name": "🛡️ Safety Triage Agent", "desc": "Menilai risiko dan keamanan emosional"},
    "TCA": {"name": "🤝 Therapeutic Coach Agent", "desc": "Menyusun rencana dukungan CBT"},
    "CMA": {"name": "📋 Case Management Agent", "desc": "Mengatur jadwal dan eskalasi kasus"},
    "IA": {"name": "📊 Insights Agent", "desc": "Menyusun analisis dan tren agregat"},
}


def _sanitize_reasoning_text(value: Any, max_len: int = 220) -> str:
    if not isinstance(value, str):
        return ""
    cleaned = " ".join(value.strip().split())
    if len(cleaned) <= max_len:
        return cleaned
    return f"{cleaned[: max_len - 1].rstrip()}…"


def _build_reasoning_payload(node_name: str, node_state: Dict[str, Any]) -> Dict[str, Any] | None:
    stage_map = {
        "aika_decision": "intent_assessment",
        "parallel_crisis": "risk_assessment",
        "execute_tca": "support_planning",
        "execute_cma": "resource_coordination",
        "execute_ia": "insight_analysis",
        "synthesize": "response_synthesis",
    }

    stage = stage_map.get(node_name)
    if stage is None:
        return None

    summary = ""
    if node_name == "aika_decision":
        summary = _sanitize_reasoning_text(node_state.get("agent_reasoning"))
        if not summary:
            intent = node_state.get("intent") or "unknown"
            needs_agents = bool(node_state.get("needs_agents", False))
            summary = (
                f"Menilai intent '{intent}' dan memutuskan {'perlu' if needs_agents else 'tidak perlu'} agen tambahan."
            )
    elif node_name in AGENT_STATUS_MESSAGES:
        summary = AGENT_STATUS_MESSAGES.get(node_name, "Menjalankan langkah agen khusus.")
    elif node_name == "synthesize":
        summary = "Menggabungkan hasil analisis menjadi respons akhir yang konsisten."

    summary = _sanitize_reasoning_text(summary)
    if not summary:
        return None

    payload: Dict[str, Any] = {
        "stage": stage,
        "summary": summary,
        "source_node": node_name,
        "timestamp": datetime.utcnow().isoformat(),
    }

    intent = node_state.get("intent")
    if isinstance(intent, str) and intent:
        payload["intent"] = intent

    intent_confidence = node_state.get("intent_confidence")
    if isinstance(intent_confidence, (int, float)):
        payload["confidence"] = float(intent_confidence)

    needs_agents = node_state.get("needs_agents")
    if isinstance(needs_agents, bool):
        payload["needs_agents"] = needs_agents

    risk_level = node_state.get("severity")
    if isinstance(risk_level, str) and risk_level:
        payload["risk_level"] = risk_level

    return payload


async def _chunk_response_text(
    text: str,
    chunk_size: int = 24,
    delay_seconds: float = 0.008,
) -> AsyncGenerator[str, None]:
    """Yield a fully-generated response in small word-boundary chunks."""
    if not text:
        return

    i = 0
    while i < len(text):
        end = min(i + chunk_size, len(text))

        if end < len(text) and text[end - 1].isalpha() and text[end].isalpha():
            next_space = text.find(" ", end)
            if next_space != -1 and next_space - i <= chunk_size * 3:
                end = next_space + 1

        yield text[i:end]
        await asyncio.sleep(delay_seconds)
        i = end
