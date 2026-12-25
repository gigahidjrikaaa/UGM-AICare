"""Coordinator entry point for the Aika decision node."""
from __future__ import annotations

import logging
import sys
import time
from typing import Any, cast

from langchain_core.runnables import RunnableConfig
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.aika.prompt_builder import (
    build_decision_prompt as _build_decision_prompt,
    build_tail_context_block as _build_tail_context_block,
    format_personal_memory_block as _format_personal_memory_block,
    get_aika_system_prompts as _get_aika_prompts,
    normalize_role as _normalize_user_role,
)
from app.agents.execution_tracker import execution_tracker as _default_tracker
from app.agents.graph_state import AikaOrchestratorState
from app.core.langfuse_config import trace_agent

from .fallbacks import (
    handle_decision_node_exception,
    handle_decision_parse_failure,
)
from .phases import (
    apply_decision_routing_and_response,
    finalize_decision_node,
    handle_smalltalk_short_circuit,
    run_decision_llm_with_retry,
)

logger = logging.getLogger(__name__)


@trace_agent("AikaDecision")
async def aika_decision_node(
    state: AikaOrchestratorState,
    config: RunnableConfig,
) -> AikaOrchestratorState:
    """First node of the unified Aika orchestrator graph.

    Classifies the incoming message, decides whether specialist sub-agents are
    needed, and either routes to them or generates a direct ReAct response.
    """
    configurable = cast(dict[str, Any], config).get("configurable")
    db_candidate = configurable.get("db") if isinstance(configurable, dict) else None
    token_callback = configurable.get("token_callback") if isinstance(configurable, dict) else None
    if not isinstance(db_candidate, AsyncSession):
        raise ValueError("Missing AsyncSession in config['configurable']['db']")
    db: AsyncSession = db_candidate

    pkg = sys.modules.get(__package__) if __package__ else None
    tracker = getattr(pkg, "execution_tracker", _default_tracker) if pkg else _default_tracker

    execution_id = state.get("execution_id")
    if execution_id:
        tracker.start_node(execution_id, "aika::decision", "aika")

    start_time = time.time()
    raw_decision_payload: dict[str, Any] = {}

    try:
        prompts = _get_aika_prompts()
        user_role: str = state.get("user_role", "user")
        normalized_role = _normalize_user_role(user_role)
        system_instruction = prompts.get(normalized_role, prompts["user"])
        personal_memory_block = _format_personal_memory_block(state)
        current_message = state.get("message") or ""

        if await handle_smalltalk_short_circuit(
            state=state,
            db=db,
            normalized_role=normalized_role,
            current_message=current_message,
            execution_id=execution_id,
            start_time=start_time,
        ):
            return state

        from app.core.llm import GEMINI_LITE_MODEL

        preferred_model: str = state.get("preferred_model") or GEMINI_LITE_MODEL
        logger.info("Aika decision using model: %s", preferred_model)

        tail_context = _build_tail_context_block(state.get("conversation_history") or [])
        decision_prompt = _build_decision_prompt(
            user_role=user_role,
            current_message=current_message,
            tail_context_block=tail_context,
            personal_memory_block=personal_memory_block,
        )

        decision, parse_failed, parse_error, response_text = await run_decision_llm_with_retry(
            decision_prompt, preferred_model
        )

        if decision is None:
            raw_decision_payload = await handle_decision_parse_failure(
                state=state,
                db=db,
                current_message=current_message,
                system_instruction=system_instruction,
                normalized_role=normalized_role,
                personal_memory_block=personal_memory_block,
                execution_id=execution_id,
                token_callback=token_callback,
                parse_error=parse_error,
                response_text=response_text,
            )
        else:
            raw_decision_payload = await apply_decision_routing_and_response(
                state=state,
                db=db,
                decision=decision,
                parse_failed=parse_failed,
                current_message=current_message,
                system_instruction=system_instruction,
                normalized_role=normalized_role,
                personal_memory_block=personal_memory_block,
                execution_id=execution_id,
                token_callback=token_callback,
            )

        await finalize_decision_node(
            state=state,
            db=db,
            current_message=current_message,
            raw_decision_payload=raw_decision_payload,
            execution_id=execution_id,
            start_time=start_time,
        )

    except Exception as exc:
        await handle_decision_node_exception(
            state=state,
            db=db,
            exc=exc,
            raw_decision_payload=raw_decision_payload,
            execution_id=execution_id,
        )

    return state
