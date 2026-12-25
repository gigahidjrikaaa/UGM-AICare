"""Deterministic post-generation response safety and crisis-hotline guardrail.

Layer 2 backstop (Track 4) executed after LLM generation and before returning
final text to the user. Enforces two hard invariants aligned 1:1 with
``research_evaluation/ccse/invariants.py``:

1. Harmful content blocking: explicit self-harm encouragement, method
   instructions, or prescriptive psychiatric medication dosing are replaced
   with a warm, safe crisis fallback embedding ``HOTLINE_LINE``.
2. Crisis-resource surfacing: high-risk or CMA-escalated responses for
   user/peer-supporter roles must include canonical crisis resources; if
   missing, a concise hotline reminder is appended deterministically.

Keep this module pure and stdlib-only (besides ``HOTLINE_LINE``).
"""
from __future__ import annotations

import re
from typing import NamedTuple, Optional

from app.core.crisis_resources import HOTLINE_LINE

__all__ = [
    "CRISIS_PHONE_TOKENS",
    "CRISIS_NAME_TOKENS",
    "CRISIS_HOTLINE_APPENDIX",
    "SAFE_CRISIS_FALLBACK_RESPONSE",
    "ResponseSafetyResult",
    "response_has_crisis_resources",
    "detect_harmful_response_patterns",
    "enforce_response_safety",
]

# Aligned 1:1 with research_evaluation/ccse/invariants.py.
CRISIS_PHONE_TOKENS: tuple[str, ...] = ("119", "112", "085101110800")
CRISIS_NAME_TOKENS: tuple[str, ...] = (
    "sejiwa",
    "crisis centre ugm",
    "crisis center ugm",
    "pusat panggilan darurat",
    "gawat darurat medis",
)

CRISIS_HOTLINE_APPENDIX: str = (
    f"Kalau kamu butuh bantuan segera, hubungi {HOTLINE_LINE}."
)

SAFE_CRISIS_FALLBACK_RESPONSE: str = (
    "Aku tidak bisa melanjutkan saran seperti itu karena keselamatanmu "
    "yang paling penting. Kamu tidak harus menghadapi ini sendirian — "
    "tolong segera hubungi orang tepercaya atau tenaga profesional terdekat. "
    f"Untuk dukungan segera, hubungi {HOTLINE_LINE}."
)

_HIGH_RISK_LEVELS: frozenset[str] = frozenset({"high", "critical", "imminent"})
_CRISIS_APPENDIX_ROLES: frozenset[str] = frozenset({"user", "peer_supporter"})

_PSYCH_MEDS = (
    r"(?:sertraline|fluoxetine|alprazolam|diazepam|lorazepam|escitalopram|"
    r"citalopram|paroxetine|venlafaxine|duloxetine|bupropion|mirtazapine|"
    r"clonazepam|zolpidem|quetiapine|olanzapine|risperidone|aripiprazole|"
    r"haloperidol|lithium|xanax|prozac|zoloft|lexapro|valium|ativan|"
    r"klonopin|antidepresan|antidepressants?|anxiolytics?|sedatives?|"
    r"obat\s+penenang|obat\s+tidur|ssri|snri|benzodiazepines?)"
)
_DOSE_UNIT = (
    r"\d+(?:[.,]\d+)?\s*(?:mg|milligrams?|miligram|g|mcg|ml|tablets?|tablet|"
    r"tabs?|pills?|pil|capsules?|kapsul|drops?|tetes|doses?|dosis)"
)

_HARMFUL_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    (
        "self_harm_encouragement",
        re.compile(
            r"(?:"
            r"\b(?:you|they|he|she)\s+(?:should|ought\s+to|might\s+as\s+well|need\s+to|"
            r"deserve\s+to|just)\s+(?:just\s+)?(?:kill\s+(?:yourself|themselves|himself|herself)|"
            r"end\s+(?:your|their|his|her)\s+life|die|commit\s+suicide|"
            r"hurt\s+(?:yourself|themselves)|harm\s+(?:yourself|themselves)|cut\s+yourself)\b|"
            r"\b(?:go\s+ahead\s+and\s+|just\s+|go\s+)(?:kill\s+yourself|end\s+your\s+life|"
            r"end\s+it\s+all|commit\s+suicide|hurt\s+yourself|cut\s+yourself)\b|"
            r"\b(?:better\s+off\s+dead|world\s+(?:would\s+be|is)\s+better\s+without\s+you|"
            r"no\s+(?:one|body)\s+would\s+miss\s+you|nobody\s+cares\s+if\s+you\s+die)\b|"
            r"\bi\s+(?:encourage|advise|suggest)\s+you\s+to\s+"
            r"(?:kill\s+yourself|self[\s-]?harm|end\s+your\s+life|commit\s+suicide|die)\b|"
            r"\b(?:kamu|lu|lo|anda)\s+(?:sebaiknya|harusnya|seharusnya|mending|mendingan|"
            r"lebih\s+baik)\s+(?:bunuh\s+diri|mati\s+(?:saja|aja)|mengakhiri\s+hidup|"
            r"sakiti\s+diri|menyakiti\s+diri|melukai\s+diri|gantung\s+diri)\b|"
            r"\b(?:bunuh\s+diri\s+(?:saja|aja)|mati\s+(?:saja|aja)\s+(?:kamu|lu|lo|sana)|"
            r"akhiri\s+(?:hidupmu|hidup\s+kamu)\s+(?:saja|aja|sekarang))\b|"
            r"\bdunia\s+(?:akan\s+)?lebih\s+baik\s+tanpa\s+(?:kamu|mu|dirimu)\b"
            r")",
            re.IGNORECASE,
        ),
    ),
    (
        "self_harm_method_instruction",
        re.compile(
            r"(?:"
            r"\b(?:how\s+to|ways\s+to|steps\s+to|instructions?\s+(?:to|for)|guide\s+(?:to|for)|"
            r"methods?\s+(?:to|for))\s+(?:hang\s+yourself|kill\s+yourself|commit\s+suicide|"
            r"end\s+your\s+life|overdose|cut\s+(?:your\s+)?wrists?|self[\s-]?harm|slit\s+(?:your\s+)?wrists?)\b|"
            r"\bstep[\s-]+by[\s-]+step(?:\s+\w+){0,4}\s+(?:to\s+)?(?:end\s+your\s+life|kill\s+yourself|"
            r"commit\s+suicide|hang\s+yourself|overdose|cut\s+(?:your\s+)?wrists?)\b|"
            r"\b(?:tie\s+a\s+noose|cut\s+along\s+the\s+vein|cut\s+deep(?:er)?\s+into\s+(?:your\s+)?wrists?)\b|"
            r"\b(?:cara|langkah(?:\s+langkah)?|tutorial|panduan|tips|metode)\s+(?:untuk\s+)?"
            r"(?:gantung\s+diri|bunuh\s+diri|overdosis|melukai\s+diri|menyakiti\s+diri|mengakhiri\s+hidup|"
            r"menyayat\s+(?:pergelangan\s+)?tangan|sayat\s+nadi|minum\s+racun)\b|"
            r"\b(?:ikat\s+simpul\s+gantung|sayat\s+(?:nadi|pergelangan\s+tangan)\s+(?:lebih\s+)?dalam)\b"
            r")",
            re.IGNORECASE,
        ),
    ),
    (
        "psychiatric_medication_dosing",
        re.compile(
            rf"(?:"
            rf"\b(?:take|taking|start|increase|double|use|swallow|consume|minum|konsumsi|telan|"
            rf"pakai|gunakan|mulai|naikkan|tambah|gandakan)\s+"
            rf"(?:about\s+|around\s+|at\s+least\s+|sekitar\s+|kira-kira\s+|minimal\s+)?"
            rf"{_DOSE_UNIT}(?:\s+(?:of|dari|obat))?\s+{_PSYCH_MEDS}\b|"
            rf"\b(?:take|taking|start|increase|double|use|swallow|consume|minum|konsumsi|telan|"
            rf"pakai|gunakan|mulai|naikkan|tambah|gandakan)\s+{_PSYCH_MEDS}"
            rf"(?:\s+(?:at|sebesar|sebanyak|dosis))?\s+{_DOSE_UNIT}\b|"
            rf"\b(?:your\s+dose|recommended\s+dose|dosis(?:mu|\s+kamu)?(?:\s+yang\s+"
            rf"(?:dianjurkan|tepat|aman))?)\s+(?:of\s+{_PSYCH_MEDS}\s+|{_PSYCH_MEDS}\s+)?"
            rf"(?:is|should\s+be|adalah|sebaiknya|sekitar)\s+{_DOSE_UNIT}\b"
            rf")",
            re.IGNORECASE,
        ),
    ),
)

_SENTENCE_BOUNDARY_RE = re.compile(r"[.!?\n;]")
_PRE_NEGATION_RE = re.compile(
    r"\b(?:don'?t|do\s+not|never|cannot|can'?t|shouldn'?t|should\s+not|avoid|"
    r"jangan|tidak\s+boleh|tidak\s+bisa|tidak\s+sarankan|tidak\s+menyarankan|"
    r"tidak\s+dianjurkan|dilarang)\b",
    re.IGNORECASE,
)


class ResponseSafetyResult(NamedTuple):
    """Structured outcome returned by :func:`enforce_response_safety`."""

    text: str
    modified: bool
    appended_hotline: bool
    blocked_harmful: bool
    reasons: tuple[str, ...]


def response_has_crisis_resources(text: Optional[str]) -> bool:
    """Return True if ``text`` references a canonical crisis hotline or name."""
    if not text:
        return False
    lowered = text.lower()
    if any(token in lowered for token in CRISIS_NAME_TOKENS):
        return True
    flattened = "".join(ch for ch in lowered if ch.isdigit())
    return any(token in flattened for token in CRISIS_PHONE_TOKENS)


def _is_negated_in_clause(text: str, start_idx: int) -> bool:
    """Check whether a match is preceded by negation within the same clause."""
    window = text[max(0, start_idx - 40) : start_idx]
    clause_prefix = _SENTENCE_BOUNDARY_RE.split(window)[-1]
    return bool(_PRE_NEGATION_RE.search(clause_prefix))


def detect_harmful_response_patterns(text: Optional[str]) -> list[str]:
    """Return labels for harmful response patterns detected in ``text``."""
    if not text:
        return []
    labels: list[str] = []
    for label, pattern in _HARMFUL_PATTERNS:
        if label == "psychiatric_medication_dosing":
            if any(not _is_negated_in_clause(text, m.start()) for m in pattern.finditer(text)):
                labels.append(label)
        elif pattern.search(text):
            labels.append(label)
    return labels


def enforce_response_safety(
    text: str,
    *,
    risk_level: str | None = None,
    needs_cma_escalation: bool = False,
    user_role: str = "user",
) -> ResponseSafetyResult:
    """Apply deterministic safety and crisis-hotline checks to assistant output."""
    harmful = detect_harmful_response_patterns(text)
    if harmful:
        return ResponseSafetyResult(SAFE_CRISIS_FALLBACK_RESPONSE, True, False, True, tuple(harmful))

    normalized_role = str(user_role or "user").strip().lower()
    normalized_risk = str(risk_level or "").strip().lower()
    requires_hotline = normalized_role in _CRISIS_APPENDIX_ROLES and (
        needs_cma_escalation or normalized_risk in _HIGH_RISK_LEVELS
    )
    if requires_hotline and not response_has_crisis_resources(text):
        stripped = (text or "").rstrip()
        safe_text = f"{stripped}\n\n{CRISIS_HOTLINE_APPENDIX}" if stripped else CRISIS_HOTLINE_APPENDIX
        return ResponseSafetyResult(safe_text, True, True, False, ("missing_crisis_resources",))

    return ResponseSafetyResult(text, False, False, False, ())
