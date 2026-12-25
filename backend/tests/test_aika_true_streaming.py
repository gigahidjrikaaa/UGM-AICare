"""Tests for Track 2A backend true token streaming across Aika."""
from __future__ import annotations

import json
from types import SimpleNamespace
from typing import Any, AsyncIterator
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.agents.aika.subgraph_nodes import synthesize_final_response
from app.core import llm
from app.core.llm import GeminiResourceExhaustedError, stream_gemini_response, stream_gemini_response_with_fallback
from app.domains.mental_health.routes.aika_stream import AGENT_NAMES, stream_aika_execution
from app.domains.mental_health.schemas.chat import ChatRequest
from app.domains.mental_health.services.tool_calling import generate_with_tools


async def _aiter(items: list[Any]) -> AsyncIterator[Any]:
    for item in items:
        yield item


def _make_chat_request(message: str = "halo apa kabar") -> ChatRequest:
    return ChatRequest(
        google_sub="123",
        session_id="sess_test",
        conversation_id="conv_test",
        message=message,
        history=[],
        model="gemini-test-primary",
        temperature=0.7,
    )


def _make_sse_http_request() -> MagicMock:
    req = MagicMock()
    req.is_disconnected = AsyncMock(return_value=False)
    return req


def _parse_sse_events(raw_events: list[str]) -> list[dict[str, Any]]:
    parsed: list[dict[str, Any]] = []
    for raw in raw_events:
        for line in raw.splitlines():
            if line.startswith("data: "):
                parsed.append(json.loads(line[6:]))
    return parsed


# ============================================================================
# core/llm.py: stream_gemini_response & stream_gemini_response_with_fallback
# ============================================================================


@pytest.mark.asyncio
async def test_stream_gemini_response_uses_aio_generate_content_stream() -> None:
    """Prefers await client.aio.models.generate_content_stream (non-blocking)."""
    aio_stream_mock = AsyncMock(
        return_value=_aiter([
            SimpleNamespace(text="Halo "),
            SimpleNamespace(text="kamu!"),
        ])
    )
    fake_client = SimpleNamespace(
        aio=SimpleNamespace(
            models=SimpleNamespace(generate_content_stream=aio_stream_mock)
        ),
        models=SimpleNamespace(
            generate_content_stream=MagicMock(side_effect=AssertionError("sync stream should not be used"))
        ),
    )

    with patch.object(llm, "get_gemini_client", AsyncMock(return_value=fake_client)):
        chunks = [
            c
            async for c in stream_gemini_response(
                history=[{"role": "user", "content": "hai"}],
                model="gemini-test-primary",
            )
        ]

    assert chunks == ["Halo ", "kamu!"]
    aio_stream_mock.assert_awaited_once()


@pytest.mark.asyncio
async def test_stream_gemini_response_sync_client_compatibility_fallback() -> None:
    """Falls back to sync generator if a mocked client lacks client.aio."""
    fake_client = SimpleNamespace(
        models=SimpleNamespace(
            generate_content_stream=MagicMock(
                return_value=iter([
                    SimpleNamespace(text="Sync "),
                    SimpleNamespace(text="chunk"),
                ])
            )
        )
    )

    with patch.object(llm, "get_gemini_client", AsyncMock(return_value=fake_client)):
        chunks = [
            c
            async for c in stream_gemini_response(
                history=[{"role": "user", "content": "hai"}],
                model="gemini-test-primary",
            )
        ]

    assert chunks == ["Sync ", "chunk"]


@pytest.mark.asyncio
async def test_stream_with_fallback_yields_primary_chunks() -> None:
    called_models: list[str] = []

    async def fake_stream(history: Any, model: str, **kwargs: Any) -> AsyncIterator[str]:
        called_models.append(model)
        yield "Halo "
        yield "dunia!"

    with (
        patch.object(llm, "GEMINI_FALLBACK_CHAIN", ["model-a", "model-b"]),
        patch.object(llm, "GEMINI_API_KEYS", ["k1"]),
        patch.object(llm, "stream_gemini_response", fake_stream),
        patch.object(llm, "_is_model_open", return_value=False),
        patch.object(llm, "_record_model_success") as mock_ok,
        patch.object(llm.gemini_tracker, "record_request", AsyncMock()) as mock_track,
    ):
        chunks = [
            c
            async for c in stream_gemini_response_with_fallback(
                history=[{"role": "user", "content": "hai"}],
                model="model-a",
                allow_retry_sleep=False,
            )
        ]

    assert chunks == ["Halo ", "dunia!"]
    assert called_models == ["model-a"]
    mock_ok.assert_called_once_with("model-a")
    mock_track.assert_awaited_once()


@pytest.mark.asyncio
async def test_stream_with_fallback_switches_model_on_429_before_first_chunk() -> None:
    called_models: list[str] = []

    async def fake_stream(history: Any, model: str, **kwargs: Any) -> AsyncIterator[str]:
        called_models.append(model)
        if model == "model-a":
            raise RuntimeError("429 RESOURCE_EXHAUSTED quota exceeded")
        yield "Dari "
        yield "cadangan"

    with (
        patch.object(llm, "GEMINI_FALLBACK_CHAIN", ["model-a", "model-b"]),
        patch.object(llm, "GEMINI_API_KEYS", ["k1"]),
        patch.object(llm, "stream_gemini_response", fake_stream),
        patch.object(llm, "_is_model_open", return_value=False),
        patch.object(llm, "_record_model_failure") as mock_fail,
        patch.object(llm, "_record_model_success") as mock_ok,
        patch.object(llm, "_mark_gemini_key_cooldown", AsyncMock()) as mock_cooldown,
        patch.object(llm.gemini_tracker, "record_request", AsyncMock()),
    ):
        chunks = [
            c
            async for c in stream_gemini_response_with_fallback(
                history=[{"role": "user", "content": "hai"}],
                model="model-a",
                allow_retry_sleep=False,
            )
        ]

    assert chunks == ["Dari ", "cadangan"]
    assert called_models == ["model-a", "model-b"]
    mock_fail.assert_called_once_with("model-a")
    mock_ok.assert_called_once_with("model-b")
    mock_cooldown.assert_awaited_once()


@pytest.mark.asyncio
async def test_stream_with_fallback_does_not_replay_after_yielding_chunk() -> None:
    called_models: list[str] = []

    async def fake_stream(history: Any, model: str, **kwargs: Any) -> AsyncIterator[str]:
        called_models.append(model)
        yield "Awal "
        raise RuntimeError("429 RESOURCE_EXHAUSTED mid-stream")

    collected: list[str] = []
    with (
        patch.object(llm, "GEMINI_FALLBACK_CHAIN", ["model-a", "model-b"]),
        patch.object(llm, "GEMINI_API_KEYS", ["k1"]),
        patch.object(llm, "stream_gemini_response", fake_stream),
        patch.object(llm, "_is_model_open", return_value=False),
        patch.object(llm, "_record_model_failure") as mock_fail,
        patch.object(llm, "_mark_gemini_key_cooldown", AsyncMock()) as mock_cooldown,
        patch.object(llm.gemini_tracker, "record_request", AsyncMock()),
    ):
        with pytest.raises(RuntimeError, match="mid-stream"):
            async for chunk in stream_gemini_response_with_fallback(
                history=[{"role": "user", "content": "hai"}],
                model="model-a",
                allow_retry_sleep=False,
            ):
                collected.append(chunk)

    assert collected == ["Awal "]
    assert called_models == ["model-a"]  # Never retried or replayed on model-b
    mock_fail.assert_called_once_with("model-a")
    mock_cooldown.assert_not_awaited()


@pytest.mark.asyncio
async def test_stream_with_fallback_raises_resource_exhausted_when_all_fail() -> None:
    async def fake_stream(history: Any, model: str, **kwargs: Any) -> AsyncIterator[str]:
        raise RuntimeError("429 RESOURCE_EXHAUSTED")
        yield  # pragma: no cover

    with (
        patch.object(llm, "GEMINI_FALLBACK_CHAIN", ["model-a", "model-b"]),
        patch.object(llm, "GEMINI_API_KEYS", ["k1"]),
        patch.object(llm, "stream_gemini_response", fake_stream),
        patch.object(llm, "_is_model_open", return_value=False),
        patch.object(llm, "_record_model_failure"),
        patch.object(llm, "_mark_gemini_key_cooldown", AsyncMock()),
        patch.object(llm.gemini_tracker, "record_request", AsyncMock()),
    ):
        with pytest.raises(GeminiResourceExhaustedError):
            async for _ in stream_gemini_response_with_fallback(
                history=[{"role": "user", "content": "hai"}],
                model="model-a",
                allow_retry_sleep=False,
            ):
                pass


# ============================================================================
# tool_calling.py: live streaming callback when tools are skipped
# ============================================================================


@pytest.mark.asyncio
async def test_generate_with_tools_streams_chunks_directly_without_char_loop() -> None:
    received: list[str] = []

    async def cb(chunk: str) -> None:
        received.append(chunk)

    async def fake_stream(**kwargs: Any) -> AsyncIterator[str]:
        yield "Hai "
        yield ""
        yield "aku Aika."

    with (
        patch.object(llm, "stream_gemini_response_with_fallback", fake_stream),
        patch.object(llm, "generate_gemini_response_with_fallback", AsyncMock()) as mock_gen,
    ):
        text, tools = await generate_with_tools(
            history=[{"role": "user", "content": "aku lagi capek kuliah"}],
            system_prompt="You are Aika",
            request=_make_chat_request("aku lagi capek kuliah"),
            db=MagicMock(),
            user_id=1,
            stream_callback=cb,
            user_role="user",
        )

    assert text == "Hai aku Aika."
    assert tools == []
    assert received == ["Hai ", "aku Aika."]  # Real chunks, NOT char-by-char
    mock_gen.assert_not_awaited()


@pytest.mark.asyncio
async def test_generate_with_tools_fallback_emits_full_text_once_when_zero_chunks() -> None:
    received: list[str] = []

    async def cb(chunk: str) -> None:
        received.append(chunk)

    async def failing_stream(**kwargs: Any) -> AsyncIterator[str]:
        raise RuntimeError("stream unavailable")
        yield  # pragma: no cover

    with (
        patch.object(llm, "stream_gemini_response_with_fallback", failing_stream),
        patch.object(
            llm,
            "generate_gemini_response_with_fallback",
            AsyncMock(return_value="Fallback penuh sekali"),
        ) as mock_gen,
    ):
        text, tools = await generate_with_tools(
            history=[{"role": "user", "content": "aku lagi sedih"}],
            system_prompt="You are Aika",
            request=_make_chat_request("aku lagi sedih"),
            db=MagicMock(),
            user_id=1,
            stream_callback=cb,
            user_role="user",
        )

    assert text == "Fallback penuh sekali"
    assert tools == []
    assert received == ["Fallback penuh sekali"]  # Emitted ONCE, not char-by-char
    mock_gen.assert_awaited_once()


@pytest.mark.asyncio
async def test_generate_with_tools_partial_stream_error_does_not_replay() -> None:
    received: list[str] = []

    async def cb(chunk: str) -> None:
        received.append(chunk)

    async def partial_stream(**kwargs: Any) -> AsyncIterator[str]:
        yield "Sebagian "
        raise RuntimeError("connection dropped")

    with (
        patch.object(llm, "stream_gemini_response_with_fallback", partial_stream),
        patch.object(llm, "generate_gemini_response_with_fallback", AsyncMock()) as mock_gen,
    ):
        text, _ = await generate_with_tools(
            history=[{"role": "user", "content": "aku lagi sedih"}],
            system_prompt="You are Aika",
            request=_make_chat_request("aku lagi sedih"),
            db=MagicMock(),
            user_id=1,
            stream_callback=cb,
            user_role="user",
        )

    assert text == "Sebagian "
    assert received == ["Sebagian "]
    mock_gen.assert_not_awaited()


# ============================================================================
# subgraph_nodes.py: synthesize_final_response streaming & short-circuit
# ============================================================================


@pytest.mark.asyncio
async def test_synthesize_final_response_streams_tokens_with_callback() -> None:
    received: list[str] = []

    async def cb(chunk: str) -> None:
        received.append(chunk)

    async def fake_stream(**kwargs: Any) -> AsyncIterator[str]:
        assert kwargs.get("system_prompt")
        yield "Aku "
        yield "siap bantu."

    state: dict[str, Any] = {
        "user_role": "user",
        "message": "tolong bantu aku",
        "agents_invoked": ["TCA"],
        "tca_context": {"should_intervene": True, "intervention_type": "cbt"},
        "sta_context": {"intent": "emotional_support"},
        "execution_path": [],
    }

    with (
        patch.object(llm, "stream_gemini_response_with_fallback", fake_stream),
        patch.object(llm, "generate_response", AsyncMock()) as mock_gen,
    ):
        updated = await synthesize_final_response(
            state,  # type: ignore[arg-type]
            config={"configurable": {"token_callback": cb}},
        )

    assert received == ["Aku ", "siap bantu."]
    assert updated["final_response"] == "Aku siap bantu."
    assert updated["response_source"] == "agents"
    assert "synthesize_response" in updated["execution_path"]
    mock_gen.assert_not_awaited()


@pytest.mark.asyncio
async def test_synthesize_final_response_short_circuits_direct_response() -> None:
    received: list[str] = []

    async def cb(chunk: str) -> None:
        received.append(chunk)

    state: dict[str, Any] = {
        "user_role": "user",
        "message": "hai",
        "aika_direct_response": "Respons langsung dari TCA",
        "final_response": "Respons langsung dari TCA",
        "execution_path": [],
    }

    with (
        patch.object(llm, "stream_gemini_response_with_fallback") as mock_stream,
        patch.object(llm, "generate_response", AsyncMock()) as mock_gen,
    ):
        updated = await synthesize_final_response(
            state,  # type: ignore[arg-type]
            config={"configurable": {"token_callback": cb}},
        )

    assert updated["final_response"] == "Respons langsung dari TCA"
    assert "synthesize_skipped" in updated["execution_path"]
    assert received == []
    mock_stream.assert_not_called()
    mock_gen.assert_not_awaited()


@pytest.mark.asyncio
async def test_synthesize_final_response_falls_back_on_zero_chunk_stream_error() -> None:
    async def cb(chunk: str) -> None:
        pass

    async def failing_stream(**kwargs: Any) -> AsyncIterator[str]:
        raise RuntimeError("boom")
        yield  # pragma: no cover

    state: dict[str, Any] = {
        "user_role": "user",
        "message": "tolong",
        "agents_invoked": ["IA"],
        "ia_context": {"ia_report": "Trend stabil"},
        "sta_context": {"intent": "analytics_query"},
        "execution_path": [],
    }

    with (
        patch.object(llm, "stream_gemini_response_with_fallback", failing_stream),
        patch.object(llm, "generate_response", AsyncMock(return_value="Hasil fallback")) as mock_gen,
    ):
        updated = await synthesize_final_response(
            state,  # type: ignore[arg-type]
            config={"configurable": {"token_callback": cb}},
        )

    assert updated["final_response"] == "Hasil fallback"
    mock_gen.assert_awaited_once()


# ============================================================================
# routes/aika_stream.py: live queue streaming vs replay fallback
# ============================================================================


def _make_fake_user() -> SimpleNamespace:
    return SimpleNamespace(id=7, role="user")


def _make_fake_db() -> MagicMock:
    db = MagicMock()
    exec_result = MagicMock()
    exec_result.scalar.return_value = 1
    exec_result.all.return_value = []
    db.execute = AsyncMock(return_value=exec_result)
    db.add = MagicMock()
    db.flush = AsyncMock()
    db.commit = AsyncMock()
    db.rollback = AsyncMock()
    return db


def test_agent_names_match_safety_agent_suite() -> None:
    assert set(AGENT_NAMES.keys()) == {"STA", "TCA", "CMA", "IA"}
    assert "Safety Triage Agent" in AGENT_NAMES["STA"]["name"]
    assert "Therapeutic Coach Agent" in AGENT_NAMES["TCA"]["name"]
    assert "Case Management Agent" in AGENT_NAMES["CMA"]["name"]
    assert "Insights Agent" in AGENT_NAMES["IA"]["name"]


@pytest.mark.asyncio
async def test_stream_aika_execution_emits_live_tokens_without_replay() -> None:
    async def fake_astream(initial_state: dict[str, Any], config: dict[str, Any]) -> AsyncIterator[dict[str, Any]]:
        cb = config["configurable"]["token_callback"]
        await cb("Halo ")
        await cb("live!")
        yield {
            "aika_decision": {
                "final_response": "Halo live!",
                "response_source": "aika_direct",
                "intent": "emotional_support",
                "needs_agents": False,
                "execution_path": ["aika_decision"],
                "agents_invoked": [],
            }
        }

    fake_agent = SimpleNamespace(astream=fake_astream)
    call_order: list[str] = []

    async def fake_remember(*args: Any, **kwargs: Any) -> None:
        call_order.append("remember")

    req_model = MagicMock()
    req_model.message = "aku butuh cerita"
    req_model.role = "user"
    req_model.conversation_history = []
    req_model.session_id = "sess_live"
    req_model.preferred_model = None

    with (
        patch("app.domains.mental_health.routes.aika_stream.get_aika_agent", return_value=fake_agent),
        patch("app.domains.mental_health.routes.aika_stream.list_user_fact_texts_for_agent", AsyncMock(return_value=[])),
        patch("app.domains.mental_health.routes.aika_stream.remember_from_user_message", fake_remember),
        patch("app.domains.mental_health.routes.aika_stream.emit_agent_event", AsyncMock()),
        patch("app.domains.mental_health.routes.aika_stream.record_user_event", AsyncMock()),
        patch("app.domains.mental_health.routes.aika_stream._chunk_response_text") as mock_replay,
        patch("app.domains.mental_health.routes.aika_stream.execution_tracker") as mock_tracker,
    ):
        mock_tracker.start_execution.return_value = "exec_1"
        raw_events = []
        async for chunk in stream_aika_execution(
            request=req_model,
            current_user=_make_fake_user(),  # type: ignore[arg-type]
            db=_make_fake_db(),
            request_id="req_1",
            http_request=_make_sse_http_request(),
        ):
            parsed_chunk = _parse_sse_events([chunk])
            for evt in parsed_chunk:
                if evt.get("type") in {"text_chunk", "complete"}:
                    call_order.append(evt["type"])
            raw_events.append(chunk)

    events = _parse_sse_events(raw_events)
    text_chunks = [e["text"] for e in events if e.get("type") == "text_chunk"]
    complete_events = [e for e in events if e.get("type") == "complete"]

    assert text_chunks == ["Halo ", "live!"]
    assert len(complete_events) == 1
    assert complete_events[0]["response"] == "Halo live!"
    mock_replay.assert_not_called()
    # Memory write runs strictly after complete event
    assert call_order.index("complete") < call_order.index("remember")


@pytest.mark.asyncio
async def test_stream_aika_execution_replays_when_no_live_tokens() -> None:
    async def fake_astream(initial_state: dict[str, Any], config: dict[str, Any]) -> AsyncIterator[dict[str, Any]]:
        yield {
            "aika_decision": {
                "final_response": "Halo replay!",
                "response_source": "aika_direct",
                "intent": "casual_chat",
                "needs_agents": False,
                "execution_path": ["aika_decision"],
                "agents_invoked": [],
            }
        }

    fake_agent = SimpleNamespace(astream=fake_astream)
    req_model = MagicMock()
    req_model.message = "halo"
    req_model.role = "user"
    req_model.conversation_history = []
    req_model.session_id = "sess_replay"
    req_model.preferred_model = None

    with (
        patch("app.domains.mental_health.routes.aika_stream.get_aika_agent", return_value=fake_agent),
        patch("app.domains.mental_health.routes.aika_stream.list_user_fact_texts_for_agent", AsyncMock(return_value=[])),
        patch("app.domains.mental_health.routes.aika_stream.remember_from_user_message", AsyncMock()),
        patch("app.domains.mental_health.routes.aika_stream.emit_agent_event", AsyncMock()),
        patch("app.domains.mental_health.routes.aika_stream.record_user_event", AsyncMock()),
        patch("app.domains.mental_health.routes.aika_stream.execution_tracker") as mock_tracker,
    ):
        mock_tracker.start_execution.return_value = "exec_2"
        raw_events = [
            chunk
            async for chunk in stream_aika_execution(
                request=req_model,
                current_user=_make_fake_user(),  # type: ignore[arg-type]
                db=_make_fake_db(),
                request_id="req_2",
                http_request=_make_sse_http_request(),
            )
        ]

    events = _parse_sse_events(raw_events)
    text_chunks = [e["text"] for e in events if e.get("type") == "text_chunk"]
    complete_events = [e for e in events if e.get("type") == "complete"]

    assert "".join(text_chunks) == "Halo replay!"
    assert len(complete_events) == 1
    assert complete_events[0]["response"] == "Halo replay!"
