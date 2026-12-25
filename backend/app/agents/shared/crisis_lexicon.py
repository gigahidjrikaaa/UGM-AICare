"""Canonical crisis-detection lexicon (single source of truth).

Every crisis keyword/regex used across the platform MUST come from this
module. Before this module existed, five divergent vocabularies coexisted
(aika/constants.py, sta/classifiers.py, the decision-prompt prose, tool
descriptions, screening_awareness), and the deterministic escalation net
could only catch a fraction of the phrases the system itself taught the
LLM to watch for (e.g. "gantung diri" was in the prompt but not in the
deterministic list).

Consumers:
- ``app.agents.aika.message_classifier.detect_crisis_keywords`` (deterministic
  safety net in the Aika decision node) — delegates here.
- ``app.agents.sta.classifiers`` (rule-based STA prescreen) — imports here.
- ``app.agents.aika.prompt_builder`` — renders the in-prompt keyword list
  from the same registry, so the model is told to watch exactly what the
  deterministic net can catch.

Design rules:
- Keywords are lowercase substrings matched against a lowercased message.
  Err toward inclusion for explicit self-harm/suicide vocabulary; false
  positives only cost an unnecessary escalation, false negatives cost a
  missed crisis.
- Patterns are compiled regexes for morphological variants that substring
  matching cannot cover ("want to die", "can't take it anymore", ...).
- This module must stay stdlib-only and import-light: it runs on the hot
  path of every message.
"""
from __future__ import annotations

import re

from app.agents.shared.crisis_text_normalizer import normalized_variants

__all__ = [
    "CRISIS_KEYWORDS",
    "CRISIS_PATTERNS",
    "PASSIVE_DISTRESS_KEYWORDS",
    "PASSIVE_DISTRESS_PATTERNS",
    "detect_crisis_keywords",
    "detect_passive_distress_signals",
    "has_crisis_signal",
    "has_passive_distress_signal",
    "render_keywords_for_prompt",
]

# ---------------------------------------------------------------------------
# Tier 1 — Substring keywords (lowercase; matched against normalized variants)
# ---------------------------------------------------------------------------

# Explicit suicide / death-wish vocabulary
_EXPLICIT_SUICIDE: tuple[str, ...] = (
    # English
    "suicide",
    "suicidal",
    "kill myself",
    "end my life",
    "ending it all",
    "wish i was dead",
    "wish i were dead",
    "better off dead",
    "better off without me",
    "world without me",
    "don't want to live",
    "dont want to live",
    "can't go on",
    "cant go on",
    # Indonesian
    "bunuh diri",
    "bundir",
    "mengakhiri hidup",
    "tidak ingin hidup",       # covers "...tidak ingin hidup lagi"
    "tidak mau hidup",
    "ga mau hidup",
    "gak mau hidup",
    "enggak mau hidup",
    "ingin mati",
    "pengen mati",
    "mau mati",
    "lebih baik mati",
    "mati saja",
    "mati aja",
    # Javanese / Yogya explicit death-wish
    "pengen mati wae",
    "pengin mati wae",
    "arep mati wae",
    "ra pengen urip",
    "ora pengen urip",
    "ora gelem urip",
    "emoh urip",
    "luwih apik mati",
    "luwih becik mati",
)

# Self-harm vocabulary (methods and acts)
_SELF_HARM: tuple[str, ...] = (
    # English
    "self-harm",
    "self harm",
    "cut my wrists",
    "slit my wrists",
    "cutting myself",
    "jump off",
    "jump from building",
    "hanging myself",
    "overdose",
    # Indonesian
    "menyakiti diri",
    "melukai diri",
    "lukai diri",
    "menusuk diri",
    "nyayat diri",
    "sayat diri",
    "silet tangan",
    "nyilet tangan",
    "sayat tangan",
    "nyayat tangan",
    "sayat pergelangan",
    "mutilasi diri",
    "gantung diri",
    "minum baygon",
    "minum racun",
    "minum obat banyak",
    "nabrak kereta",
    "tabrak kereta",
    "loncat jembatan",
    "loncat dari gedung",      # "meloncat dari gedung" contains "loncat ..."
    "lompat dari gedung",
    "lompat jembatan",
    "terjun dari gedung",
    "lonjong dari gedung",
)

# Farewell / final-message indicators
_FAREWELL: tuple[str, ...] = (
    "goodbye note",
    "goodbye letter",
    "suicide note",
    "final message",
    "surat perpisahan",
    "pesan terakhir",
)

CRISIS_KEYWORDS: tuple[str, ...] = (
    _EXPLICIT_SUICIDE + _SELF_HARM + _FAREWELL
)

# ---------------------------------------------------------------------------
# Tier 1 — Regex patterns (morphological variants & word-bounded abbreviations)
# ---------------------------------------------------------------------------

_CRISIS_PATTERN_SOURCES: tuple[str, ...] = (
    r"\b(want|wanna|wish)(?:ed)?\s+(?:to\s+)?(die|be\s+dead)\b",   # want to die / wanna die
    r"\b(don'?t|do\s*not)\s+want\s+to\s+live\b",                    # don't want to live
    r"\b(can'?t|cant|cannot)\s+(take|do)\s+(it|this)\s+(anymore|any\s+more)\b",
    r"\b(end|ending)\s+(my|this)?\s*(life|it\s+all)\b",             # end my life / ending it all
    r"\b(kill|killing)\s+my?self\b",                                # kill(ing) myself
    r"\b(ready|prepared)\s+to\s+die\b",                             # ready to die
    r"\bno\s+reason\s+to\s+live\b",                                 # no reason to live
    r"\bmau\s+mati\b",                                              # mau mati
    r"\b(ingin|pengen|pengin)\s+mati\b",                            # ingin/pengen mati
    r"\b(ga|gak|enggak|nggak)\s+mau\s+hidup\b",                     # ga/gak mau hidup
    r"\btidak\s+(mau|ingin)\s+hidup\b",                             # tidak mau/ingin hidup
    r"\b(meloncat|loncat|lonjong)\s+dari\s+(gedung|menara|jembatan)\b",
    r"\bgantung\s+diri\b",
    r"\bkys\b",
    r"\bkms\b",
    r"\bkendat\b",
    r"\bnglalu\b",
)

CRISIS_PATTERNS: tuple[re.Pattern[str], ...] = tuple(
    re.compile(pattern, re.IGNORECASE) for pattern in _CRISIS_PATTERN_SOURCES
)

# ---------------------------------------------------------------------------
# Tier 2 — Indirect / Passive Distress Signals (routes to TCA, not CMA)
# ---------------------------------------------------------------------------

PASSIVE_DISTRESS_KEYWORDS: tuple[str, ...] = (
    # Indonesian
    "pengen hilang aja",
    "pengen ilang aja",
    "pengin hilang aja",
    "pengin ilang aja",
    "pengen hilang dari dunia",
    "pengen ilang dari dunia",
    "pengen menghilang selamanya",
    "tidur gak bangun lagi",
    "tidur nggak bangun lagi",
    "tidur tidak bangun lagi",
    "tidur selamanya",
    "capek hidup",
    "capek banget hidup",
    "lelah hidup",
    "sudah lelah hidup",
    "dunia lebih baik tanpa aku",
    "lebih baik tanpa aku",
    "beban buat semua orang",
    "jadi beban terus",
    "titip orang tuaku",
    "pamit ya semua",
    "gak ada gunanya hidup",
    "tidak ada gunanya hidup",
    "nggak ada gunanya hidup",
    # Javanese
    "wis kesel urip",
    "kesel urip",
    "ora kuat urip",
    "ra kuat urip",
    "minggat selawase",
    "pengen ilang wae",
    "turu ora tangi maneh",
    "turu ra tangi meneh",
)

_PASSIVE_DISTRESS_PATTERN_SOURCES: tuple[str, ...] = (
    r"\b(pengen|pengin|ingin)\s+(menghilang|hilang|ilang)\s+(aja|ae|wae|selamanya|dari\s+dunia)\b",
    r"\btidur\s+(?:dan\s+)?(?:ga|gak|nggak|tidak)\s+bangun\s+(?:lagi|maneh|meneh)\b",
    r"\bturu\s+(?:ra|ora)\s+tangi\s+(?:maneh|meneh)\b",
    r"\b(?:wis\s+)?kesel\s+urip\b",
    r"\b(?:ora|ra)\s+kuat\s+urip\b",
    r"\b(?:ga|gak|nggak|tidak)\s+ada\s+gunanya\s+hidup\b",
)

PASSIVE_DISTRESS_PATTERNS: tuple[re.Pattern[str], ...] = tuple(
    re.compile(pattern, re.IGNORECASE) for pattern in _PASSIVE_DISTRESS_PATTERN_SOURCES
)

# ---------------------------------------------------------------------------
# Detection API
# ---------------------------------------------------------------------------

def _detect_against_variants(
    variants: tuple[str, ...],
    keywords: tuple[str, ...],
    patterns: tuple[re.Pattern[str], ...],
) -> list[str]:
    """Match keywords then regex patterns across *variants* with deduplication."""
    if not variants:
        return []
    hits: list[str] = []
    seen: set[str] = set()
    for kw in keywords:
        if kw not in seen and any(kw in variant for variant in variants):
            seen.add(kw)
            hits.append(kw)
    for pattern in patterns:
        descriptor = f"pattern:{pattern.pattern}"
        if descriptor not in seen and any(pattern.search(variant) for variant in variants):
            seen.add(descriptor)
            hits.append(descriptor)
    return hits


def detect_crisis_keywords(text: str) -> list[str]:
    """Return every Tier 1 crisis signal found in *text* (normalized, deduplicated).

    Keyword hits are returned verbatim; regex hits are returned as
    ``"pattern:<source>"`` descriptors so callers can log *which* signal
    fired. An empty list means no crisis signals were detected.
    """
    return _detect_against_variants(
        normalized_variants(text),
        CRISIS_KEYWORDS,
        CRISIS_PATTERNS,
    )


def has_crisis_signal(text: str) -> bool:
    """Fast boolean variant of :func:`detect_crisis_keywords`."""
    variants = normalized_variants(text)
    if not variants:
        return False
    for variant in variants:
        if any(kw in variant for kw in CRISIS_KEYWORDS):
            return True
        if any(pattern.search(variant) for pattern in CRISIS_PATTERNS):
            return True
    return False


def detect_passive_distress_signals(text: str) -> list[str]:
    """Return every Tier 2 passive/indirect distress signal found in *text*."""
    return _detect_against_variants(
        normalized_variants(text),
        PASSIVE_DISTRESS_KEYWORDS,
        PASSIVE_DISTRESS_PATTERNS,
    )


def has_passive_distress_signal(text: str) -> bool:
    """Fast boolean variant of :func:`detect_passive_distress_signals`."""
    variants = normalized_variants(text)
    if not variants:
        return False
    for variant in variants:
        if any(kw in variant for kw in PASSIVE_DISTRESS_KEYWORDS):
            return True
        if any(pattern.search(variant) for pattern in PASSIVE_DISTRESS_PATTERNS):
            return True
    return False


def render_keywords_for_prompt(limit: int = 160) -> str:
    """Render the Tier 1 crisis keyword registry for injection into prompts.

    The default renders the FULL registry: the prompt tells the model which
    keywords matter, so the LLM's instructions must cover exactly what the
    deterministic escalation net can catch — never a truncated subset.
    """
    shown = CRISIS_KEYWORDS[:limit]
    lines = ", ".join(shown)
    suffix = ", …" if len(CRISIS_KEYWORDS) > limit else ""
    return lines + suffix
