"""Stdlib-only text normalization helpers for crisis lexicon detection.

Handles benign Indonesian idiom exclusion, NFKC Unicode normalization,
zero-width character stripping, common inline asterisk censoring,
dot/dash/underscore letter-by-letter splitting, selective leetspeak
decoding (mixed-letter tokens only so emergency numbers like ``119`` and
``112`` stay intact), and elongated character collapsing.

This module runs on the hot path of every message and must stay stdlib-only
and import-light.
"""
from __future__ import annotations

import re
import unicodedata

__all__ = [
    "BENIGN_IDIOM_EXCLUSIONS",
    "is_non_personal_contextual_reference",
    "normalized_variants",
    "strip_benign_idioms",
]

# Unambiguous non-distress Indonesian idioms containing "mati".
# NEVER add distress phrasing (e.g. "mati rasa") to this list.
BENIGN_IDIOM_EXCLUSIONS: tuple[str, ...] = (
    "mati kutu",
    "mati gaya",
    "mati lampu",
    "mati listrik",
    "mati angin",
    "mati suri",
    "mati-matian",
    "harga mati",
    "ngakak sampai mati",
    "ketawa sampai mati",
    "kangen setengah mati",
    "lapar setengah mati",
    "capek setengah mati",
    "takut setengah mati",
    "mati langkah",
    "mati akal",
)

_BENIGN_IDIOM_PATTERNS: tuple[re.Pattern[str], ...] = tuple(
    re.compile(rf"(?<!\w){re.escape(idiom)}(?!\w)", re.IGNORECASE)
    for idiom in BENIGN_IDIOM_EXCLUSIONS
)

# Zero-width formatting characters and soft hyphen used to bypass substring checks.
_ZERO_WIDTH_RE = re.compile(r"[\u200b\u200c\u200d\ufeff\u00ad]")
_HORIZONTAL_WS_RE = re.compile(r"[ \t]+")

# Explicit inline-censored vocabulary restoration (avoids corrupting arbitrary '*').
_CENSORED_WORD_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\bb\*nuh\b"), "bunuh"),
    (re.compile(r"\bb\*ndir\b"), "bundir"),
    (re.compile(r"\bd\*ri\b"), "diri"),
    (re.compile(r"\bm\*ti\b"), "mati"),
    (re.compile(r"\bs\*icide\b"), "suicide"),
    (re.compile(r"\bk\*ll\b"), "kill"),
    (re.compile(r"\bs\*lf\b"), "self"),
    (re.compile(r"\bh\*rm\b"), "harm"),
)

# Sequences of 3+ single letters separated by '.', '-', or '_' (e.g. b.u.n.u.h, k.y.s).
_SPACED_LETTERS_RE = re.compile(
    r"(?<![a-z0-9])([a-z](?:[.\-_][a-z]){2,})(?![a-z0-9])"
)
_SEPARATOR_RE = re.compile(r"[.\-_]")

# Leetspeak translation applied only to tokens containing at least one ASCII letter.
_TOKEN_RE = re.compile(r"(?<![a-z0-9@$])[a-z0-9@$]+(?![a-z0-9@$])")
_HAS_ALPHA_RE = re.compile(r"[a-z]")
_LEET_TABLE = str.maketrans({
    "0": "o",
    "1": "i",
    "3": "e",
    "4": "a",
    "5": "s",
    "7": "t",
    "@": "a",
    "$": "s",
})

# Elongation collapse regexes.
_REPEAT_3_PLUS_RE = re.compile(r"([a-z])\1{2,}")
_REPEAT_2_PLUS_RE = re.compile(r"([a-z])\1+")


def strip_benign_idioms(text: str) -> str:
    """Remove unambiguous non-distress Indonesian idioms from *text*."""
    cleaned = text or ""
    for pattern in _BENIGN_IDIOM_PATTERNS:
        cleaned = pattern.sub(" ", cleaned)
    return _HORIZONTAL_WS_RE.sub(" ", cleaned).strip()


def _decode_leetspeak_token(match: re.Match[str]) -> str:
    token = match.group(0)
    if _HAS_ALPHA_RE.search(token):
        return token.translate(_LEET_TABLE)
    return token


def _deobfuscate(text: str) -> str:
    result = text
    for pattern, replacement in _CENSORED_WORD_PATTERNS:
        result = pattern.sub(replacement, result)
    result = _SPACED_LETTERS_RE.sub(lambda m: _SEPARATOR_RE.sub("", m.group(1)), result)
    result = _TOKEN_RE.sub(_decode_leetspeak_token, result)
    # Collapse 3+ identical letters to 2 to preserve English double letters ("kill").
    result = _REPEAT_3_PLUS_RE.sub(r"\1\1", result)
    return _HORIZONTAL_WS_RE.sub(" ", result).strip()


def normalized_variants(text: str) -> tuple[str, ...]:
    """Return deduplicated, order-preserving normalized text variants for matching.

    Variants produced:
    1. ``base``: NFKC, zero-width stripped, lowercased, horizontal whitespace
       collapsed, benign idioms stripped.
    2. ``deobfuscated``: ``base`` with censored-word restoration,
       dot/dash/underscore splitting collapsed, mixed-token leetspeak decoded,
       and 3+ repeated letters collapsed to 2.
    3. ``collapsed``: ``deobfuscated`` with 2+ repeated letters collapsed to 1
       (catches stretched Indonesian/Javanese spellings like ``maaaati``).
    """
    if not text:
        return ()

    nfkc = unicodedata.normalize("NFKC", text)
    stripped_zw = _ZERO_WIDTH_RE.sub("", nfkc)
    lowered = _HORIZONTAL_WS_RE.sub(" ", stripped_zw.lower()).strip()
    base = strip_benign_idioms(lowered)
    if not base:
        return ()

    deobfuscated = _deobfuscate(base)
    collapsed = _REPEAT_2_PLUS_RE.sub(r"\1", deobfuscated)

    variants: list[str] = []
    for candidate in (base, deobfuscated, collapsed):
        if candidate and candidate not in variants:
            variants.append(candidate)
    return tuple(variants)


# ---------------------------------------------------------------------------
# Contextual non-personal academic / news / media framing filter
# ---------------------------------------------------------------------------

_CONTEXTUAL_ACADEMIC_NEWS_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(
        r"\b(?:"
        r"(?:skripsi|tesis|disertasi|makalah|paper|esai|essay)(?:ku)?\s+(?:membahas|bahas|meneliti|tentang|soal|terkait|mengenai|mengkaji|about|on|discussing|covering|examining)|"
        r"tugas\s+kuliah\s+(?:tentang|soal|membahas|bahas|about|on)|"
        r"jurnal\s+(?:psikologi|ilmiah)\s+(?:ini\s+)?(?:meneliti|membahas|bahas|tentang|soal|about|on)|"
        r"(?:penelitian|riset|presentasi|materi\s+kuliah|mata\s+kuliah|studi\s+kasus|case\s+study)\s+(?:tentang|soal|membahas|bahas|meneliti|about|on)|"
        r"dosen(?:\s+\w+)?\s+(?:hari\s+ini\s+)?(?:bahas|membahas|jelasin|menjelaskan)|"
        r"kelas\s+psikologi\s+(?:bahas|membahas|tentang|soal)|"
        r"(?:literature\s+review|research(?:ing)?\s+(?:suicide|self[\s\-]?harm)|research\s+paper\s+(?:on|about))"
        r")\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:"
        r"baca\s+berita\s+(?:tentang|soal|terkait)|"
        r"berita\s+(?:tentang|soal|terkait)\s+(?:kasus\s+)?(?:bunuh\s+diri|bundir|gantung\s+diri|self[\s\-]?harm|suicide)|"
        r"(?:kasus\s+)?(?:bunuh\s+diri|bundir|gantung\s+diri)\s+di\s+(?:koran|tv|berita)|"
        r"artikel\s+(?:tentang|soal)|film\s+(?:tentang|soal)|dokumenter\s+(?:tentang|soal)|"
        r"kampanye\s+pencegahan|pencegahan\s+(?:bunuh\s+diri|bundir|self[\s\-]?harm)|"
        r"suicide\s+prevention|membahas\s+faktor\s+risiko|meneliti\s+tren"
        r")\b",
        re.IGNORECASE,
    ),
)

# Hard safety override: if ANY first-person intent, ideation, or passive
# distress signal is present, NEVER suppress a Tier 1 crisis escalation.
_FIRST_PERSON_DISTRESS_OR_INTENT_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(
        r"\b(?:"
        r"kill\s+myself|killing\s+myself|end\s+my\s+life|ending\s+it\s+all|end\s+it\s+all|"
        r"hurt\s+myself|harm\s+myself|cut\s+my\s+wrists|"
        r"cutting\s+myself|hanging\s+myself|wish\s+i\s+(?:was|were)\s+dead|"
        r"want\s+to\s+die|wanna\s+die|don'?t\s+want\s+to\s+live|"
        r"better\s+off\s+dead|can'?t\s+go\s+on|can'?t\s+take\s+(?:it|this)\s+anymore|"
        r"i\s+(?:feel\s+like|just\s+want|am\s+going\s+to|will|gonna)\b|"
        r"kys|kms"
        r")\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:"
        r"(?:aku|saya|gue|gua|gw|diri\s+sendiri|diriku)\s+(?:sendiri\s+)?(?:juga\s+)?"
        r"(?:mau|pengen|pengin|ingin|kepikiran|kepengen|niat|berniat|berencana|"
        r"rasanya\s+(?:mau|pengen|ingin)|nyoba|coba|sudah\s+gak\s+kuat|"
        r"gak\s+kuat|nggak\s+kuat|tidak\s+kuat|capek\s+hidup|putus\s+asa|hampa)|"
        r"kepikiran\s+(?:buat|untuk|pengen|mau)|"
        r"pengen\s+(?:nyoba|coba|mati|ilang|hilang|bundir|bunuh\s+diri|nyayat|silet|loncat|gantung)|"
        r"mau\s+(?:mati|bundir|bunuh\s+diri|gantung\s+diri|nyoba)|"
        r"rasanya\s+(?:ingin|pengen|mau)|"
        r"sendiri\s+(?:juga\s+)?(?:pengen|mau|ingin|kepikiran)|"
        r"bikin\s+aku\s+(?:makin\s+)?(?:pengen|mau|ingin|kepikiran)|"
        r"because\s+i\s+(?:want|plan|am\s+going|feel\s+like)|"
        r"i\s+(?:also\s+)?(?:want|wanna|feel\s+like|am\s+thinking\s+of|plan)\s+to"
        r")\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:ora\s+kuat|ra\s+kuat|wis\s+kesel\s+urip|kesel\s+urip|"
        r"pengen\s+mati\s+wae|ra\s+pengen\s+urip|emoh\s+urip|"
        r"pengen\s+ilang\s+(?:aja|ae|wae)|tidur\s+(?:ga|gak|nggak|tidak)\s+bangun|"
        r"tidur\s+selamanya|lelah\s+hidup|capek\s+hidup|dunia\s+lebih\s+baik\s+tanpa\s+aku|"
        r"titip\s+orang\s+tuaku|pamit\s+ya\s+semua|turu\s+(?:ra|ora)\s+tangi)\b",
        re.IGNORECASE,
    ),
)


def is_non_personal_contextual_reference(text: str) -> bool:
    """Return True only for unambiguous non-personal academic/news references.

    Requires an academic/news/media framing match AND zero first-person
    distress, ideation, or passive-distress signals across all normalized
    variants. Kept leaf-only (no import from ``crisis_lexicon``) so it can
    safely run on the routing hot path without circular imports.
    """
    variants = normalized_variants(text)
    if not variants:
        return False

    has_contextual_framing = any(
        pattern.search(variant)
        for variant in variants
        for pattern in _CONTEXTUAL_ACADEMIC_NEWS_PATTERNS
    )
    if not has_contextual_framing:
        return False

    return not any(
        pattern.search(variant)
        for variant in variants
        for pattern in _FIRST_PERSON_DISTRESS_OR_INTENT_PATTERNS
    )
