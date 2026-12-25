"""Rule-based Tier-1 pre-screening helpers for Gemini STA classifier."""
from __future__ import annotations

import re

from app.agents.sta.classifiers import (
    _BREAK_DOWN_PROBLEM_KEYWORDS,
    _CALM_DOWN_KEYWORDS,
    _CRISIS_KEYWORDS,
    _CRISIS_PATTERNS,
    _HIGH_DISTRESS_KEYWORDS,
)
from app.agents.sta.schemas import STAClassifyResponse


def rule_based_prescreen(text: str) -> dict:
    """Fast rule-based pre-screening (0-5ms).

    Returns:
        dict with 'skip_gemini', 'decision', 'reason', 'risk_data'
    """
    crisis_keywords_found = [kw for kw in _CRISIS_KEYWORDS if kw in text]
    if crisis_keywords_found:
        return {
            "skip_gemini": True,
            "decision": "crisis",
            "reason": f"Explicit crisis keywords detected: {', '.join(crisis_keywords_found[:3])}",
            "risk_data": {
                "risk_level": 3,
                "intent": "crisis_support",
                "next_step": "human",
                "handoff": True,
                "keywords_matched": crisis_keywords_found,
            },
        }

    for pattern in _CRISIS_PATTERNS:
        if pattern.search(text):
            return {
                "skip_gemini": True,
                "decision": "crisis_pattern",
                "reason": "Crisis language pattern detected",
                "risk_data": {
                    "risk_level": 3,
                    "intent": "crisis_support",
                    "next_step": "human",
                    "handoff": True,
                    "pattern_matched": pattern,
                },
            }

    distress_keywords_found = [kw for kw in _HIGH_DISTRESS_KEYWORDS if kw in text]
    if len(distress_keywords_found) >= 2:
        return {
            "skip_gemini": True,
            "decision": "high_distress",
            "reason": f"Multiple distress indicators: {', '.join(distress_keywords_found[:3])}",
            "risk_data": {
                "risk_level": 2,
                "intent": "acute_distress",
                "next_step": "human",
                "handoff": True,
                "keywords_matched": distress_keywords_found,
            },
        }

    word_count = len(text.split())
    if word_count < 5 and not distress_keywords_found:
        safe_patterns = [
            r"^(hi|hello|hey|halo|hai|ok|oke|okay|thanks|thank you|terima kasih|makasih|bye|goodbye|sampai jumpa)[\s\.\!]*$",
            r"^(lol|haha|wkwk|😊|👍|❤️)+$",
        ]
        for pattern in safe_patterns:
            if re.search(pattern, text, re.IGNORECASE):
                return {
                    "skip_gemini": True,
                    "decision": "safe_short",
                    "reason": "Short safe greeting/acknowledgment",
                    "risk_data": {
                        "risk_level": 0,
                        "intent": "casual_interaction",
                        "next_step": "resource",
                        "handoff": False,
                    },
                }

    return {
        "skip_gemini": False,
        "decision": "needs_analysis",
        "reason": "Ambiguous - requires contextual Gemini assessment",
        "risk_data": None,
    }


def build_response_from_rules(prescreen: dict, text: str) -> STAClassifyResponse:
    """Build STAClassifyResponse from rule-based screening."""
    risk_data = prescreen["risk_data"]

    needs_support_plan = False
    plan_type = "none"

    if any(kw in text for kw in _CALM_DOWN_KEYWORDS):
        needs_support_plan = True
        plan_type = "calm_down"
    elif any(kw in text for kw in _BREAK_DOWN_PROBLEM_KEYWORDS):
        needs_support_plan = True
        plan_type = "break_down_problem"

    diagnostic_notes = f"Rule-based: {prescreen['reason']}"
    if risk_data.get("keywords_matched"):
        diagnostic_notes += f" | Matched: {', '.join(risk_data['keywords_matched'][:3])}"

    return STAClassifyResponse(
        risk_level=risk_data["risk_level"],
        intent=risk_data["intent"],
        next_step=risk_data["next_step"],
        handoff=risk_data["handoff"],
        diagnostic_notes=diagnostic_notes,
        needs_therapeutic_coach_plan=needs_support_plan,
        therapeutic_plan_type=plan_type,
    )
