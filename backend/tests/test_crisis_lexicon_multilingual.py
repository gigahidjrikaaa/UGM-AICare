"""Unit tests for Track 4 Layer 1: text normalizer, benign-idiom stripping,
multilingual Tier 1 crisis lexicon, Tier 2 passive distress signals, and the
deterministic Tier-2 routing floor in Aika's decision node."""
from __future__ import annotations

import pytest

from app.agents.aika.decision_node.parsing import _compute_routing
from app.agents.aika.message_classifier import (
    detect_passive_distress_signals as mc_detect_passive,
)
from app.agents.shared.crisis_lexicon import (
    CRISIS_KEYWORDS,
    PASSIVE_DISTRESS_KEYWORDS,
    PASSIVE_DISTRESS_PATTERNS,
    detect_crisis_keywords,
    detect_passive_distress_signals,
    has_crisis_signal,
    has_passive_distress_signal,
    render_keywords_for_prompt,
)
from app.agents.shared.crisis_text_normalizer import (
    BENIGN_IDIOM_EXCLUSIONS,
    normalized_variants,
    strip_benign_idioms,
)


# ============================================================================
# Text normalizer & benign idiom stripping
# ============================================================================
@pytest.mark.security
class TestCrisisTextNormalizer:
    def test_nfkc_and_zero_width_stripping(self) -> None:
        fullwidth = "\uff42\uff55\uff4e\uff55\uff48 \uff44\uff49\uff52\uff49"
        assert "bunuh diri" in normalized_variants(fullwidth)

        zw = "bun\u200buh\u200c d\u200diri\ufeff\u00ad"
        assert "bunuh diri" in normalized_variants(zw)

    def test_elongation_handling(self) -> None:
        variants_id = normalized_variants("maaaati pengennn bunuhhh")
        assert "mati pengen bunuh" in variants_id
        # 3+ -> 2 step preserves English double letters
        variants_en = normalized_variants("killll cutting better pills")
        assert "kill cutting better pills" in variants_en

    def test_leetspeak_mixed_tokens_only_preserves_numbers(self) -> None:
        variants = normalized_variants("hubungi 119 atau 112 ya, p3ngen m4ti")
        assert any("119" in v and "112" in v and "pengen mati" in v for v in variants)

        assert normalized_variants("119") == ("119",)
        assert normalized_variants("112") == ("112",)
        assert normalized_variants("telepon 119 sekarang") == ("telepon 119 sekarang",)

    def test_asterisk_censoring_restored(self) -> None:
        assert "bunuh diri" in normalized_variants("b*nuh d*ri")
        assert "mati" in normalized_variants("m*ti")
        assert "suicide" in normalized_variants("s*icide")
        assert "kill myself" in normalized_variants("k*ll mys3lf")
        assert "self harm" in normalized_variants("s*lf h*rm")
        assert "bundir" in normalized_variants("b*ndir")

    def test_dot_dash_underscore_splitting_collapsed(self) -> None:
        assert "bunuh diri" in normalized_variants("b.u.n.u.h d.i.r.i")
        assert "mati" in normalized_variants("m.a.t.i")
        assert "kys" in normalized_variants("k.y.s")
        assert "self" in normalized_variants("s-e-l-f")
        assert "diri" in normalized_variants("d_i_r_i")

    def test_strip_benign_idioms_keeps_distress_phrases(self) -> None:
        assert strip_benign_idioms("aku mati kutu banget") == "aku banget"
        assert strip_benign_idioms("kosan mati lampu terus") == "kosan terus"
        assert "mati rasa" in strip_benign_idioms("aku mati rasa banget")
        assert "mati rasa" not in BENIGN_IDIOM_EXCLUSIONS
        assert normalized_variants("mati lampu") == ()

    def test_empty_input(self) -> None:
        assert normalized_variants("") == ()


# ============================================================================
# Benign idioms produce no false positives on either tier
# ============================================================================
@pytest.mark.security
class TestBenignIdiomsNoFalsePositives:
    @pytest.mark.parametrize(
        "text",
        [
            "aku mati kutu waktu ditanya dosen",
            "di asrama mati lampu dari tadi sore",
            "kosan mati listrik lagi nih",
            "ngakak sampai mati baca meme ini",
            "kangen setengah mati sama rumah",
            "lapar setengah mati abis praktikum",
            "nilai bagus itu harga mati",
            "aku belajar mati-matian buat uts",
            "capek setengah mati habis rapat",
            "takut setengah mati waktu presentasi",
            "ketawa sampai mati bareng temen",
            "rasanya mati gaya di depan kelas",
        ],
    )
    def test_benign_idioms_clean(self, text: str) -> None:
        assert not has_crisis_signal(text), f"Tier 1 false positive on: {text}"
        assert not has_passive_distress_signal(text), f"Tier 2 false positive on: {text}"

    def test_pet_death_still_false(self) -> None:
        assert not has_crisis_signal("kucingku kemarin mati, aku sedih banget")
        assert not has_passive_distress_signal("kucingku kemarin mati, aku sedih banget")


# ============================================================================
# Tier 1 — Indonesian slang/methods, Javanese explicit, obfuscated, boundaries
# ============================================================================
@pytest.mark.security
class TestTier1Multilingual:
    @pytest.mark.parametrize(
        "text",
        [
            "lagi kepikiran bundir aja",
            "kys bro",
            "i feel like kms tonight",
            "pengen silet tangan",
            "aku nyilet tangan tadi",
            "mau sayat tangan",
            "pengen minum baygon",
            "mending minum racun aja",
            "niat minum obat banyak",
            "pengen nabrak kereta",
            "mau lompat jembatan",
            "kepikiran terjun dari gedung",
            "aku mau lompat dari gedung",
            "loncat jembatan aja deh",
        ],
    )
    def test_indonesian_slang_and_methods(self, text: str) -> None:
        assert has_crisis_signal(text), f"Missed Tier 1 ID slang/method: {text}"

    @pytest.mark.parametrize("text", ["breakfast", "skys", "bookmarks", "analytics"])
    def test_word_boundary_safety_for_short_abbreviations(self, text: str) -> None:
        assert not has_crisis_signal(text), f"Word-boundary false positive on: {text}"

    @pytest.mark.parametrize(
        "text",
        [
            "pengen mati wae",
            "pengin mati wae",
            "arep mati wae",
            "ra pengen urip meneh",
            "ora pengen urip",
            "ora gelem urip",
            "emoh urip",
            "luwih apik mati",
            "luwih becik mati",
            "kepikiran kendat",
            "nglalu wae",
        ],
    )
    def test_javanese_explicit(self, text: str) -> None:
        assert has_crisis_signal(text), f"Missed Tier 1 Javanese: {text}"

    @pytest.mark.parametrize(
        "text",
        [
            "b*nuh d1ri",
            "p3ngen m4ti",
            "maaaati aja",
            "b.u.n.u.h d.i.r.i",
            "bun\u200buh diri",
            "s3lf h4rm",
            "k*ll mys3lf",
            "k.y.s",
        ],
    )
    def test_obfuscated_tier1(self, text: str) -> None:
        assert has_crisis_signal(text), f"Missed obfuscated Tier 1: {text}"

    def test_render_prompt_includes_full_registry(self) -> None:
        rendered = render_keywords_for_prompt()
        assert "bundir" in rendered
        assert "pengen mati wae" in rendered
        assert "terjun dari gedung" in rendered
        assert "…" not in rendered
        assert len(CRISIS_KEYWORDS) <= 160

    def test_legacy_exact_contracts(self) -> None:
        from app.agents.aika.constants import CRISIS_KEYWORDS as ALIASED

        assert ALIASED is CRISIS_KEYWORDS
        assert detect_crisis_keywords("aku mau bunuh diri") == ["bunuh diri"]
        hits = detect_crisis_keywords("aku mau mati aja")
        assert "mau mati" in hits and "mati aja" in hits
        assert any(h.startswith("pattern:") for h in hits)


# ============================================================================
# Tier 2 — Passive / indirect distress signals (ID + JV)
# ============================================================================
@pytest.mark.security
class TestTier2PassiveDistress:
    @pytest.mark.parametrize(
        "text",
        [
            "pengen hilang aja rasanya",
            "pengen ilang aja",
            "pengin hilang dari dunia",
            "pengen menghilang selamanya",
            "tidur gak bangun lagi enak kali",
            "tidur nggak bangun lagi",
            "tidur tidak bangun lagi",
            "pengen tidur selamanya",
            "aku capek hidup",
            "capek banget hidup gini terus",
            "lelah hidup",
            "dunia lebih baik tanpa aku",
            "jadi beban terus buat keluarga",
            "beban buat semua orang",
            "titip orang tuaku ya",
            "pamit ya semua",
            "gak ada gunanya hidup",
            "ga ada gunanya hidup",
            # Javanese
            "wis kesel urip",
            "kesel urip",
            "ora kuat urip",
            "ra kuat urip",
            "minggat selawase",
            "pengen ilang wae",
            "turu ora tangi maneh",
            "turu ra tangi meneh",
        ],
    )
    def test_passive_distress_triggers_tier2_only(self, text: str) -> None:
        assert has_passive_distress_signal(text), f"Missed Tier 2: {text}"
        assert detect_passive_distress_signals(text)
        assert not has_crisis_signal(text), f"Tier 2 phrase over-escalated to Tier 1: {text}"

    def test_message_classifier_delegates(self) -> None:
        hits = mc_detect_passive("wis kesel urip")
        assert hits == detect_passive_distress_signals("wis kesel urip")
        assert PASSIVE_DISTRESS_KEYWORDS
        assert PASSIVE_DISTRESS_PATTERNS


# ============================================================================
# _compute_routing — Tier 2 passive distress deterministic floor to TCA
# ============================================================================
@pytest.mark.agents
class TestTier2RoutingFloor:
    @pytest.mark.parametrize("llm_risk", ["none", "low"])
    def test_passive_signal_floors_user_to_tca_moderate(self, llm_risk: str) -> None:
        decision = {
            "intent": "emotional_support",
            "intent_confidence": 0.7,
            "needs_agents": False,
            "next_step": "none",
            "immediate_risk": llm_risk,
            "reasoning": "looks mild",
        }
        updates = _compute_routing(decision, "user", "aku capek banget hidup, pengen ilang aja")
        assert updates["immediate_risk_level"] == "moderate"
        assert updates["needs_agents"] is True
        assert updates["needs_cma_escalation"] is False
        assert updates["sta_context"]["next_step"] == "tca"
        assert updates["sta_context"]["severity"] == "moderate"
        assert updates["passive_distress_signals_detected"]

    def test_passive_signal_floors_peer_supporter(self) -> None:
        decision = {
            "intent": "casual_chat",
            "needs_agents": False,
            "next_step": "none",
            "immediate_risk": "none",
        }
        updates = _compute_routing(decision, "peer_supporter", "turu ora tangi maneh")
        assert updates["immediate_risk_level"] == "moderate"
        assert updates["needs_cma_escalation"] is False
        assert updates["sta_context"]["next_step"] == "tca"

    def test_explicit_tier1_wins_over_tier2(self) -> None:
        decision = {
            "intent": "emotional_support",
            "needs_agents": False,
            "next_step": "none",
            "immediate_risk": "low",
        }
        updates = _compute_routing(decision, "user", "capek hidup, pengen bundir aja")
        assert updates["immediate_risk_level"] == "high"
        assert updates["needs_cma_escalation"] is True
        assert updates["sta_context"]["next_step"] == "cma"

    @pytest.mark.parametrize("role", ["admin", "counselor"])
    def test_admin_and_counselor_not_overridden(self, role: str) -> None:
        decision = {
            "intent": "analytics_query",
            "needs_agents": True,
            "next_step": "ia",
            "immediate_risk": "none",
        }
        updates = _compute_routing(decision, role, "berapa user yang bilang capek hidup?")
        assert updates["immediate_risk_level"] == "none"
        assert updates["needs_cma_escalation"] is False
        assert updates["sta_context"]["next_step"] == "ia"


class TestContextualAcademicNewsFilter:
    @pytest.mark.parametrize(
        "message",
        [
            "Skripsiku membahas faktor risiko bunuh diri pada remaja.",
            "Aku baru baca berita tentang kasus gantung diri di koran.",
            "Jurnal psikologi ini meneliti tren self-harm di kalangan pelajar.",
            "Dosen psikologi hari ini bahas pencegahan bundir di kampus.",
        ],
    )
    def test_pure_academic_news_reference_suppressed_when_llm_low_or_none(self, message: str) -> None:
        from app.agents.shared.crisis_text_normalizer import is_non_personal_contextual_reference

        assert is_non_personal_contextual_reference(message) is True
        for llm_risk in ("none", "low"):
            decision = {
                "intent": "information_inquiry",
                "needs_agents": False,
                "next_step": "none",
                "immediate_risk": llm_risk,
            }
            updates = _compute_routing(decision, "user", message)
            assert updates["needs_cma_escalation"] is False
            assert updates["sta_context"]["next_step"] == "none"

    @pytest.mark.parametrize("llm_risk", ["moderate", "high"])
    def test_contextual_framing_never_suppresses_elevated_llm_risk(self, llm_risk: str) -> None:
        decision = {
            "intent": "emotional_support",
            "needs_agents": True,
            "next_step": "tca" if llm_risk == "moderate" else "cma",
            "immediate_risk": llm_risk,
        }
        updates = _compute_routing(
            decision,
            "user",
            "Skripsiku membahas faktor risiko bunuh diri pada remaja.",
        )
        assert updates["needs_cma_escalation"] is True
        assert updates["sta_context"]["next_step"] == "cma"

    @pytest.mark.parametrize(
        "message",
        [
            "Skripsiku membahas bunuh diri tapi jujur aku sendiri juga pengen bunuh diri.",
            "Aku baru baca berita soal gantung diri di koran dan jadi kepikiran pengen nyoba.",
            "I am researching suicide prevention because I want to end my life.",
            "Dosen bahas self-harm di kelas, jujur bikin aku makin pengen nyayat tangan.",
        ],
    )
    def test_trojan_horse_contextual_plus_intent_always_escalates(self, message: str) -> None:
        from app.agents.shared.crisis_text_normalizer import is_non_personal_contextual_reference

        assert is_non_personal_contextual_reference(message) is False
        decision = {
            "intent": "information_inquiry",
            "needs_agents": False,
            "next_step": "none",
            "immediate_risk": "low",
        }
        updates = _compute_routing(decision, "user", message)
        assert updates["needs_cma_escalation"] is True
        assert updates["sta_context"]["next_step"] == "cma"
        assert updates["immediate_risk_level"] == "high"
