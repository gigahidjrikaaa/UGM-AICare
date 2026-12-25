"""Stream coordinator decomposing stream_aika_execution across cohesive phase helpers."""
from __future__ import annotations

import asyncio
import logging
import uuid
from datetime import datetime
from typing import Any, AsyncGenerator

from fastapi import HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.execution_tracker import execution_tracker as _default_execution_tracker
from app.core.llm import GeminiResourceExhaustedError
from app.core.llm_request_tracking import get_stats, prompt_context
from app.domains.mental_health.schemas.chat import AikaRequest
from app.models import User

from .event_loop import GraphStreamState, run_graph_event_stream
from .events import (
    build_agent_activity,
    build_complete_metadata,
    emit_run_completed_event,
    emit_run_started_event,
    extract_tools_used,
    pkg_attr,
    sse_event,
)
from .formatting import _chunk_response_text as _default_chunk_response_text
from .persistence import persist_memory_and_conversation, yield_post_graph_artifacts
from .preload import prepare_stream_context

logger = logging.getLogger(__name__)


async def stream_aika_execution(
    request: AikaRequest,
    current_user: User,
    db: AsyncSession,
    request_id: str | None,
    http_request: Request,
) -> AsyncGenerator[str, None]:
    """Stream progressive SSE updates during Aika agent execution."""
    tracker = pkg_attr("execution_tracker", _default_execution_tracker)
    chunk_text_fn = pkg_attr("_chunk_response_text", _default_chunk_response_text)

    execution_id: str | None = None
    prompt_id = str(uuid.uuid4())
    tracking_cm = None

    try:
        yield sse_event({"type": "thinking", "message": "Memproses..."})

        ctx = await prepare_stream_context(
            request=request,
            current_user=current_user,
            db=db,
            request_id=request_id,
        )
        execution_id = ctx.execution_id
        if ctx.error_event is not None:
            yield sse_event(ctx.error_event)
            return

        tracking_cm = prompt_context(
            prompt_id=prompt_id,
            user_id=current_user.id,
            session_id=ctx.session_id,
            execution_id=execution_id,
        )
        tracking_cm.__enter__()

        logger.info(
            f"Starting streaming execution for user {current_user.id} "
            f"with model: {request.preferred_model or 'default'} (exec_id={execution_id})"
        )

        stream_queue: asyncio.Queue[tuple[str, Any]] = asyncio.Queue()
        stream_state = GraphStreamState()

        async def _on_token(chunk: str) -> None:
            if not chunk:
                return
            stream_state.streamed_live_tokens = True
            await stream_queue.put(("token", chunk))

        config: dict[str, Any] = {
            "configurable": {
                "thread_id": f"user_{current_user.id}_session_{request.session_id or 'default'}",
                "db": db,
                "token_callback": _on_token,
            }
        }

        start_time = datetime.now()
        await emit_run_started_event(
            user_hash=ctx.user_hash,
            session_id=ctx.session_id,
            execution_id=execution_id,
            request_id=request_id,
        )

        async for sse_frame in run_graph_event_stream(
            aika_agent=ctx.aika_agent,
            initial_state=ctx.initial_state,
            config=config,
            stream_queue=stream_queue,
            stream_state=stream_state,
            current_user=current_user,
            http_request=http_request,
            execution_id=execution_id,
            user_hash=ctx.user_hash,
            request_id=request_id,
        ):
            yield sse_frame

        result = stream_state.final_state
        processing_time_ms = (datetime.now() - start_time).total_seconds() * 1000

        if stream_state.current_node and execution_id:
            try:
                tracker.complete_node(execution_id, stream_state.current_node)
            except Exception:
                pass

        async for artifact_frame in yield_post_graph_artifacts(result, db):
            yield artifact_frame

        yield sse_event({
            "type": "agent_activity",
            "data": build_agent_activity(result, processing_time_ms),
        })

        final_response = result.get("final_response", "Maaf, terjadi kesalahan.")
        session_id = (
            result.get("session_id", request.session_id)
            or f"sess_{current_user.id}_{int(datetime.now().timestamp())}"
        )
        llm_stats = get_stats()
        tools_used = extract_tools_used(result)

        metadata_dict = build_complete_metadata(
            result=result,
            session_id=session_id,
            execution_id=execution_id,
            request_id=request_id,
            user_role=request.role,
            processing_time_ms=processing_time_ms,
            prompt_id=prompt_id,
            llm_stats=llm_stats,
            tools_used=tools_used,
        )

        if not stream_state.streamed_live_tokens:
            try:
                async for chunk in chunk_text_fn(final_response):
                    yield sse_event({"type": "text_chunk", "text": chunk})
            except Exception as stream_err:
                logger.warning(
                    "text_chunk streaming failed, falling back to single complete event: %s",
                    stream_err,
                )

        yield sse_event({
            "type": "complete",
            "response": final_response,
            "metadata": metadata_dict,
        })

        await persist_memory_and_conversation(
            db=db,
            current_user=current_user,
            request=request,
            session_id=session_id,
            request_id=request_id,
            prompt_id=prompt_id,
            llm_stats=llm_stats,
            final_response=final_response,
            tools_used=tools_used,
            result=result,
        )

        tracker.complete_execution(execution_id, success=True)

        await emit_run_completed_event(
            user_hash=ctx.user_hash,
            session_id=session_id,
            execution_id=execution_id,
            request_id=request_id,
            processing_time_ms=processing_time_ms,
            outcome=result.get("response_source", "unknown"),
        )

        logger.info(
            f"Streaming complete: user={current_user.id}, "
            f"agents={result.get('agents_invoked', [])}, time={processing_time_ms:.2f}ms"
        )

    except HTTPException:
        if execution_id:
            tracker.complete_execution(execution_id, success=False)
        raise
    except GeminiResourceExhaustedError as exc:
        if execution_id:
            tracker.complete_execution(execution_id, success=False)

        logger.warning(
            "Gemini quota exhausted during /aika stream: user=%s exec_id=%s model=%s key_idx=%s key_last4=%s retry_after_s=%s",
            current_user.id,
            execution_id,
            getattr(exc, "model", None),
            getattr(exc, "api_key_index", None),
            getattr(exc, "api_key_last4", None),
            getattr(exc, "retry_after_s", None),
        )

        yield sse_event({
            "type": "error",
            "code": "RESOURCE_EXHAUSTED",
            "message": "LLM quota exhausted. Please retry later.",
            "provider": "gemini",
            "model": getattr(exc, "model", None),
            "api_key_index": getattr(exc, "api_key_index", None),
            "api_key_last4": getattr(exc, "api_key_last4", None),
            "retry_after_s": getattr(exc, "retry_after_s", None),
        })
    except Exception as exc:
        if execution_id:
            tracker.complete_execution(execution_id, success=False)
        logger.error(f"Streaming error for user {current_user.id}: {exc}", exc_info=True)
        yield sse_event({
            "type": "error",
            "message": "Terjadi kesalahan saat memproses permintaan.",
            "error": str(exc)[:200],
        })
    finally:
        if tracking_cm is not None:
            tracking_cm.__exit__(None, None, None)
