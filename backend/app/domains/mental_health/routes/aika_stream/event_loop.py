"""Graph streaming event loop: consumes LangGraph astream + live token queue."""
from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass, field
from typing import Any, AsyncGenerator, Dict, Optional

from fastapi import Request

from app.agents.execution_tracker import execution_tracker as _default_execution_tracker
from app.models import User

from .events import emit_node_started_event, pkg_attr, sse_event
from .formatting import (
    AGENT_NAMES as _DEFAULT_AGENT_NAMES,
    AGENT_STATUS_MESSAGES as _DEFAULT_AGENT_STATUS_MESSAGES,
    _build_reasoning_payload as _default_build_reasoning_payload,
)

logger = logging.getLogger(__name__)

ASTREAM_TIMEOUT_SECONDS = 300


@dataclass
class GraphStreamState:
    """Mutable accumulator updated during `run_graph_event_stream`."""

    final_state: Dict[str, Any] = field(default_factory=dict)
    streamed_live_tokens: bool = False
    current_node: Optional[str] = None
    current_node_started: Optional[str] = None


async def run_graph_event_stream(
    *,
    aika_agent: Any,
    initial_state: Dict[str, Any],
    config: Dict[str, Any],
    stream_queue: asyncio.Queue[tuple[str, Any]],
    stream_state: GraphStreamState,
    current_user: User,
    http_request: Request,
    execution_id: str,
    user_hash: str,
    request_id: str | None,
) -> AsyncGenerator[str, None]:
    """Consume graph events and live token chunks, yielding SSE frames."""
    tracker = pkg_attr("execution_tracker", _default_execution_tracker)
    status_messages = pkg_attr("AGENT_STATUS_MESSAGES", _DEFAULT_AGENT_STATUS_MESSAGES)
    agent_names = pkg_attr("AGENT_NAMES", _DEFAULT_AGENT_NAMES)
    build_reasoning_fn = pkg_attr("_build_reasoning_payload", _default_build_reasoning_payload)

    sent_agents: set[str] = set()
    sent_tools: set[str] = set()
    sent_reasoning_nodes: set[str] = set()

    async def _produce_graph_events() -> None:
        try:
            async for ev in aika_agent.astream(initial_state, config):  # type: ignore
                await stream_queue.put(("node", ev))
        except asyncio.CancelledError:
            raise
        except Exception as prod_exc:
            await stream_queue.put(("error", prod_exc))
        finally:
            await stream_queue.put(("done", None))

    producer_task = asyncio.create_task(_produce_graph_events())

    try:
        while True:
            if await http_request.is_disconnected():
                logger.info(
                    "Client disconnected during Aika streaming for user %s, aborting.",
                    current_user.id,
                )
                break
            try:
                kind, payload = await asyncio.wait_for(
                    stream_queue.get(),
                    timeout=ASTREAM_TIMEOUT_SECONDS,
                )
            except asyncio.TimeoutError:
                logger.error(
                    "Aika astream timed out after %ds for user %s",
                    ASTREAM_TIMEOUT_SECONDS,
                    current_user.id,
                )
                yield sse_event({"type": "error", "message": "Response generation timed out."})
                break

            if kind == "done":
                break
            if kind == "error":
                raise payload
            if kind == "token":
                yield sse_event({"type": "text_chunk", "text": payload})
                continue

            event = payload
            for node_name, node_state in event.items():
                if node_name.startswith("__"):
                    continue

                if isinstance(node_state, dict):
                    stream_state.final_state.update(node_state)

                if node_name != stream_state.current_node and node_name in status_messages:
                    if stream_state.current_node and stream_state.current_node_started and execution_id:
                        try:
                            tracker.complete_node(execution_id, stream_state.current_node)
                        except Exception:
                            pass

                    stream_state.current_node = node_name
                    stream_state.current_node_started = node_name

                    try:
                        tracker.start_node(
                            execution_id,
                            node_name,
                            agent_id="aika",
                            input_data={"status": "started"},
                            node_type="graph_node",
                        )
                    except Exception:
                        pass

                    await emit_node_started_event(
                        node_name=node_name,
                        user_hash=user_hash,
                        session_id=initial_state["session_id"],
                        execution_id=execution_id,
                        request_id=request_id,
                    )

                    yield sse_event({
                        "type": "status",
                        "node": node_name,
                        "message": status_messages[node_name],
                    })

                if isinstance(node_state, dict) and node_name not in sent_reasoning_nodes:
                    reasoning_payload = build_reasoning_fn(node_name, node_state)
                    if reasoning_payload is not None:
                        sent_reasoning_nodes.add(node_name)
                        yield sse_event({
                            "type": "reasoning",
                            "message": reasoning_payload["summary"],
                            "data": reasoning_payload,
                        })

                if isinstance(node_state, dict) and "agents_invoked" in node_state:
                    for agent in node_state["agents_invoked"]:
                        if agent not in sent_agents:
                            sent_agents.add(agent)
                            agent_info = agent_names.get(agent, {"name": agent, "desc": ""})
                            yield sse_event({
                                "type": "agent",
                                "agent": agent,
                                "name": agent_info["name"],
                                "description": agent_info["desc"],
                            })

                if isinstance(node_state, dict):
                    current_actions = node_state.get("actions_taken", [])
                    if isinstance(current_actions, list):
                        for action in current_actions:
                            if isinstance(action, str) and action not in sent_tools:
                                sent_tools.add(action)
                                yield sse_event({"type": "tool_start", "tool": action})
                                yield sse_event({"type": "tool_end", "tool": action})
    finally:
        if not producer_task.done():
            producer_task.cancel()
        try:
            await producer_task
        except asyncio.CancelledError:
            pass
        except Exception:
            pass
