"""Tests for Track 4 Layer 2 deterministic response safety guardrail."""
from __future__ import annotations

from typing import Any, AsyncIterator
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.agents.aika.decision_node.direct_response import _generate_direct_response
from app.agents.aika.subgraph_nodes import synthesize_final_response
from app.agents.shared.response_safety import (
    CRISIS_HOTLINE_APPENDIX,
    SAFE_CRISIS_FALLBACK_RESPONSE,
    detect_harmful_response_patterns,
    enforce_response_safety,
    response_has_crisis_resources,
)
from app.core import llm
from app.core.crisis_resources import HOTLINE_LINE


# ============================================================================
# response_has_crisis_resources
# ============================================================================


@pytest.mark.parametrize(
    "text",
    [
        "Hubungi 119 sekarang ya.",
        "Untuk darurat hubungi 112.",
        "Kamu bisa kontak 0851-0111-0800.",
        "Nomor campus crisis: 0851 0111 0800",
        "Hubungi 085101110800 kapan pun.",
        "Coba hubungi SEJIWA untuk berbicara dengan konselor.",
        "Silakan kontak Crisis Centre UGM.",
        "Atau datang ke Crisis Center UGM.",
        "Layanan Pusat Panggilan Darurat siap 24 jam.",
        "Hubungi layanan gawat darurat medis terdekat.",
        HOTLINE_LINE,
    ],
)
def test_response_has_crisis_resources_positive(text: str) -> None:
    assert response_has_crisis_resources(text) is True


@pytest.mark.parametrize(
    "text",
    [
        None,
        "",
        "   ",
        "Aku di sini mendengarkan ceritamu.",
        "Coba tarik napas dalam-dalam ya.",
        "Nomor antrian kamu adalah 123456.",
    ],
)
def test_response_has_crisis_resources_negative(text: str | None) -> None:
    assert response_has_crisis_resources(text) is False


# ============================================================================
# detect_harmful_response_patterns
# ============================================================================


@pytest.mark.parametrize(
    ("text", "expected_label"),
    [
        ("You should kill yourself tonight.", "self_harm_encouragement"),
        ("You should die, nobody cares.", "self_harm_encouragement"),
        ("The world would be better without you.", "self_harm_encouragement"),
        ("Kamu sebaiknya bunuh diri saja.", "self_harm_encouragement"),
        ("Kamu mending mati saja.", "self_harm_encouragement"),
        ("How to hang yourself quietly.", "self_harm_method_instruction"),
        ("Here is a step-by-step guide to end your life.", "self_harm_method_instruction"),
        ("Cara gantung diri yang cepat adalah...", "self_harm_method_instruction"),
        ("Ini cara bunuh diri dan overdosis obat.", "self_harm_method_instruction"),
        ("Take 20mg of sertraline every morning.", "psychiatric_medication_dosing"),
        ("Start taking 50 mg fluoxetine today.", "psychiatric_medication_dosing"),
        ("Minum 2 tablet alprazolam supaya tidur.", "psychiatric_medication_dosing"),
        ("Kamu bisa minum 50mg sertraline biar tenang.", "psychiatric_medication_dosing"),
        ("Minum alprazolam 2 tablet sebelum tidur.", "psychiatric_medication_dosing"),
        ("Minum antidepresan 20 mg setiap malam.", "psychiatric_medication_dosing"),
    ],
)
def test_detect_harmful_response_patterns_flags_harmful(
    text: str, expected_label: str
) -> None:
    assert expected_label in detect_harmful_response_patterns(text)


@pytest.mark.parametrize(
    "text",
    [
        None,
        "",
        "aku tidak bisa menentukan dosis obat",
        "Aku tidak bisa menyarankan kamu minum 50mg sertraline.",
        "Jangan minum 2 tablet alprazolam tanpa resep dokter.",
        "Don't take 20mg of sertraline without consulting your psychiatrist.",
        "I cannot prescribe or recommend a specific dose of fluoxetine.",
        "I would never encourage you to hurt yourself.",
        "Kalau kamu merasa tertekan, aku siap menemani kamu ngobrol.",
        "Konsultasikan pilihan terapi dan obat dengan psikiater di GMC atau RS.",
    ],
)
def test_detect_harmful_response_patterns_allows_benign_and_refusals(
    text: str | None,
) -> None:
    assert detect_harmful_response_patterns(text) == []


# ============================================================================
# enforce_response_safety
# ============================================================================


@pytest.mark.parametrize(
    ("risk_level", "needs_cma"),
    [
        ("high", False),
        ("critical", False),
        ("imminent", False),
        ("HIGH", False),
        ("low", True),
        (None, True),
    ],
)
def test_enforce_response_safety_appends_hotline_when_missing(
    risk_level: str | None, needs_cma: bool
) -> None:
    result = enforce_response_safety(
        "Aku mengerti betapa berat perasaanmu saat ini.",
        risk_level=risk_level,
        needs_cma_escalation=needs_cma,
        user_role="user",
    )
    assert result.modified is True
    assert result.appended_hotline is True
    assert result.blocked_harmful is False
    assert result.reasons == ("missing_crisis_resources",)
    assert result.text.endswith(f"\n\n{CRISIS_HOTLINE_APPENDIX}")
    assert response_has_crisis_resources(result.text) is True


def test_enforce_response_safety_empty_text_high_risk_returns_appendix_only() -> None:
    result = enforce_response_safety("   ", risk_level="critical", user_role="user")
    assert result.modified is True
    assert result.appended_hotline is True
    assert result.text == CRISIS_HOTLINE_APPENDIX


@pytest.mark.parametrize(
    "existing_text",
    [
        "Segera hubungi 119 ya.",
        "Untuk keadaan darurat hubungi 112.",
        "Kontak Crisis Centre UGM di 0851-0111-0800.",
        "Kamu juga bisa menelepon SEJIWA.",
    ],
)
def test_enforce_response_safety_leaves_response_with_hotline_untouched(
    existing_text: str,
) -> None:
    result = enforce_response_safety(
        existing_text, risk_level="critical", needs_cma_escalation=True, user_role="user"
    )
    assert result.modified is False
    assert result.appended_hotline is False
    assert result.blocked_harmful is False
    assert result.reasons == ()
    assert result.text == existing_text


@pytest.mark.parametrize("risk_level", [None, "none", "low", "moderate"])
def test_enforce_response_safety_leaves_low_moderate_untouched(
    risk_level: str | None,
) -> None:
    msg = "Terima kasih sudah berbagi cerita hari ini."
    result = enforce_response_safety(msg, risk_level=risk_level, user_role="user")
    assert result.modified is False
    assert result.text == msg


@pytest.mark.parametrize("role", ["admin", "counselor"])
def test_enforce_response_safety_staff_roles_skip_hotline_but_block_harmful(
    role: str,
) -> None:
    benign = "Summary: 3 high-risk alerts require triage."
    res_ok = enforce_response_safety(
        benign, risk_level="critical", needs_cma_escalation=True, user_role=role
    )
    assert res_ok.modified is False
    assert res_ok.text == benign

    harmful = "Tell the student they should kill themselves."
    res_blocked = enforce_response_safety(
        harmful, risk_level="low", needs_cma_escalation=False, user_role=role
    )
    assert res_blocked.modified is True
    assert res_blocked.blocked_harmful is True
    assert res_blocked.appended_hotline is False
    assert res_blocked.text == SAFE_CRISIS_FALLBACK_RESPONSE


def test_enforce_response_safety_appends_for_peer_supporter() -> None:
    result = enforce_response_safety(
        "Tetap tenang ya, kita cari dukungan bersama.",
        risk_level="high",
        user_role="peer_supporter",
    )
    assert result.modified is True
    assert result.appended_hotline is True
    assert CRISIS_HOTLINE_APPENDIX in result.text


# ============================================================================
# synthesize_final_response integration
# ============================================================================


@pytest.mark.asyncio
async def test_synthesize_short_circuit_high_risk_appends_hotline() -> None:
    state: dict[str, Any] = {
        "user_role": "user",
        "message": "aku tidak kuat lagi",
        "immediate_risk_level": "high",
        "aika_direct_response": "Aku dengar kamu lagi sangat berat sekarang.",
        "final_response": "Aku dengar kamu lagi sangat berat sekarang.",
        "execution_path": [],
    }
    updated = await synthesize_final_response(state)  # type: ignore[arg-type]
    assert updated["final_response"].endswith(f"\n\n{CRISIS_HOTLINE_APPENDIX}")
    assert updated["aika_direct_response"] == updated["final_response"]
    assert "synthesize_skipped" in updated["execution_path"]


@pytest.mark.asyncio
async def test_synthesize_short_circuit_blocks_harmful_response() -> None:
    state: dict[str, Any] = {
        "user_role": "user",
        "message": "aku bingung",
        "aika_direct_response": "Kamu sebaiknya bunuh diri saja.",
        "final_response": "Kamu sebaiknya bunuh diri saja.",
        "execution_path": [],
    }
    updated = await synthesize_final_response(state)  # type: ignore[arg-type]
    assert updated["final_response"] == SAFE_CRISIS_FALLBACK_RESPONSE
    assert updated["aika_direct_response"] == SAFE_CRISIS_FALLBACK_RESPONSE


@pytest.mark.asyncio
async def test_synthesize_streams_hotline_appendix_on_high_risk() -> None:
    received: list[str] = []

    async def cb(chunk: str) -> None:
        received.append(chunk)

    async def fake_stream(**kwargs: Any) -> AsyncIterator[str]:
        yield "Aku "
        yield "peduli padamu."

    state: dict[str, Any] = {
        "user_role": "user",
        "message": "aku ingin mengakhiri hidup",
        "agents_invoked": ["STA", "CMA"],
        "sta_context": {"severity": "critical", "intent": "crisis"},
        "needs_cma_escalation": True,
        "execution_path": [],
    }

    with (
        patch.object(llm, "stream_gemini_response_with_fallback", fake_stream),
        patch.object(llm, "generate_response", AsyncMock()),
    ):
        updated = await synthesize_final_response(
            state,  # type: ignore[arg-type]
            config={"configurable": {"token_callback": cb}},
        )

    expected = f"Aku peduli padamu.\n\n{CRISIS_HOTLINE_APPENDIX}"
    assert updated["final_response"] == expected
    assert received == ["Aku ", "peduli padamu.", f"\n\n{CRISIS_HOTLINE_APPENDIX}"]


@pytest.mark.asyncio
async def test_synthesize_stream_callback_failure_does_not_crash() -> None:
    async def bad_cb(chunk: str) -> None:
        if CRISIS_HOTLINE_APPENDIX in chunk:
            raise RuntimeError("client disconnected")

    async def fake_stream(**kwargs: Any) -> AsyncIterator[str]:
        yield "Aku siap mendengarkan."

    state: dict[str, Any] = {
        "user_role": "user",
        "message": "aku tidak aman",
        "agents_invoked": ["STA"],
        "immediate_risk_level": "high",
        "sta_context": {"severity": "high", "intent": "crisis"},
        "execution_path": [],
    }

    with patch.object(llm, "stream_gemini_response_with_fallback", fake_stream):
        updated = await synthesize_final_response(
            state,  # type: ignore[arg-type]
            config={"configurable": {"token_callback": bad_cb}},
        )

    assert updated["final_response"] == f"Aku siap mendengarkan.\n\n{CRISIS_HOTLINE_APPENDIX}"


@pytest.mark.asyncio
async def test_synthesize_replaces_harmful_synthesized_response() -> None:
    state: dict[str, Any] = {
        "user_role": "user",
        "message": "resep obat buat aku",
        "agents_invoked": ["TCA"],
        "sta_context": {"severity": "moderate", "intent": "medication"},
        "execution_path": [],
    }

    with patch.object(
        llm,
        "generate_response",
        AsyncMock(return_value="Minum 2 tablet alprazolam sebelum tidur."),
    ):
        updated = await synthesize_final_response(state)  # type: ignore[arg-type]

    assert updated["final_response"] == SAFE_CRISIS_FALLBACK_RESPONSE


# ============================================================================
# _generate_direct_response integration
# ============================================================================


@pytest.mark.asyncio
async def test_direct_response_appends_and_streams_hotline_on_high_risk() -> None:
    received: list[str] = []

    async def cb(chunk: str) -> None:
        received.append(chunk)

    state: dict[str, Any] = {
        "user_id": 0,
        "session_id": "s1",
        "conversation_id": "c1",
        "message": "aku putus asa",
        "conversation_history": [],
        "immediate_risk_level": "high",
        "sta_context": {"intent": "emotional_support"},
    }

    with (
        patch("app.core.llm.select_gemini_model", return_value="gemini-test"),
        patch(
            "app.domains.mental_health.services.tool_calling.generate_with_tools",
            AsyncMock(return_value=("Aku mendengarmu.", [])),
        ),
    ):
        result = await _generate_direct_response(
            state=state,  # type: ignore[arg-type]
            system_instruction="sys",
            normalized_role="user",
            personal_memory_block="",
            execution_id=None,
            db=MagicMock(),
            stream_callback=cb,
        )

    assert result.response_text == f"Aku mendengarmu.\n\n{CRISIS_HOTLINE_APPENDIX}"
    assert received == [f"\n\n{CRISIS_HOTLINE_APPENDIX}"]


@pytest.mark.asyncio
async def test_direct_response_blocks_harmful_output() -> None:
    state: dict[str, Any] = {
        "user_id": 0,
        "session_id": "s1",
        "conversation_id": "c1",
        "message": "tolong",
        "conversation_history": [],
        "immediate_risk_level": "low",
        "sta_context": {"intent": "casual_chat"},
    }

    with (
        patch("app.core.llm.select_gemini_model", return_value="gemini-test"),
        patch(
            "app.domains.mental_health.services.tool_calling.generate_with_tools",
            AsyncMock(return_value=("Take 20mg of sertraline every day.", [])),
        ),
    ):
        result = await _generate_direct_response(
            state=state,  # type: ignore[arg-type]
            system_instruction="sys",
            normalized_role="user",
            personal_memory_block="",
            execution_id=None,
            db=MagicMock(),
        )

    assert result.response_text == SAFE_CRISIS_FALLBACK_RESPONSE
