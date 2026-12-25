"""Shared helper utilities for admin testing endpoints."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Dict, List, Optional

from app.core import llm
from app.domains.mental_health.schemas.chat import ChatRequest

_SEVERITY_MAP: dict[int, str] = {
    0: "low",
    1: "moderate",
    2: "high",
    3: "critical",
}


def load_rq_data(rq_type: str) -> List[Dict]:
    """Load RQ evaluation data from JSON files."""
    base_path = Path(__file__).resolve().parents[4] / "research_evaluation"

    if rq_type == "rq1":
        file_path = base_path / "rq1_crisis_detection" / "conversation_scenarios.json"
    elif rq_type == "rq2":
        file_path = base_path / "rq2_orchestration" / "orchestration_flows.json"
    elif rq_type == "rq3":
        file_path = base_path / "rq3_coaching_quality" / "coaching_scenarios.json"
    else:
        raise ValueError(f"Unknown RQ type: {rq_type}")

    if not file_path.exists():
        raise FileNotFoundError(f"RQ data file not found: {file_path}")

    with open(file_path, "r", encoding="utf-8") as f:
        return json.load(f)


def _tail_lines(file_path: Path, line_count: int) -> List[str]:
    try:
        content = file_path.read_text(encoding="utf-8", errors="ignore")
    except FileNotFoundError:
        return []
    all_lines = content.splitlines()
    if line_count <= 0:
        return all_lines
    return all_lines[-line_count:]


def _tail_text_lines(value: bytes, line_count: int = 120) -> List[str]:
    text_value = value.decode("utf-8", errors="ignore")
    lines = text_value.splitlines()
    return lines[-line_count:]


async def _default_llm_responder(
    history_for_llm: List[Dict[str, str]],
    system_prompt: Optional[str],
    _request: ChatRequest,
    _stream_callback=None,
) -> str:
    """Simple LLM responder for testing and RQ2 validation."""
    return await llm.generate_response(
        history=history_for_llm,
        model="gemini_google",
        max_tokens=1024,
        temperature=0.7,
        system_prompt=system_prompt,
    )
