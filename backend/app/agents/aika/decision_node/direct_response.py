"""Direct ReAct response generation helper when no sub-agent is needed."""
from __future__ import annotations

import inspect
import logging
import sys
from typing import Any, Literal, NamedTuple, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.aika.constants import MAX_HISTORY_TURNS as _MAX_HISTORY_TURNS
from app.agents.aika.message_classifier import (
    tool_iterations_for_intent as _tool_iterations_for_intent,
)
from app.agents.graph_state import AikaOrchestratorState
from app.agents.shared.response_safety import (
    CRISIS_HOTLINE_APPENDIX,
    enforce_response_safety,
)

from .discordance import _normalize_discordance_level

logger = logging.getLogger(__name__)


class _DirectResponseResult(NamedTuple):
    """Structured return value from ``_generate_direct_response``."""

    response_text: str
    tool_calls: list[Any]
    response_source: Literal["aika_direct", "aika_react_tools"]
    preferred_model: str


async def _generate_direct_response(
    state: AikaOrchestratorState,
    system_instruction: str,
    normalized_role: str,
    personal_memory_block: str,
    execution_id: Optional[str],
    db: AsyncSession,
    stream_callback: Optional[Any] = None,
) -> _DirectResponseResult:
    """Generate a direct Aika response when no sub-agent is needed (ReAct loop)."""
    from app.core.llm import select_gemini_model
    from app.domains.mental_health.schemas.chat import ChatRequest
    from app.domains.mental_health.services.tool_calling import generate_with_tools

    preferred_model: str = select_gemini_model(
        intent=state.get("sta_context", {}).get("intent"),
        role=normalized_role,
        has_tools=True,
        preferred_model=state.get("preferred_model"),
    )

    enhanced_system = system_instruction
    user_id = state.get("user_id")
    if normalized_role == "user" and isinstance(user_id, int) and user_id > 0:
        precomputed_addition = state.get("screening_prompt_addition")
        if isinstance(precomputed_addition, str):
            if precomputed_addition:
                enhanced_system = f"{system_instruction}\n\n{precomputed_addition}"
                logger.debug(
                    "Screening awareness reused for user %s: discordance=%s",
                    user_id,
                    state.get("discordance_level", "none"),
                )
        else:
            try:
                from app.agents.aika.screening_awareness import (
                    get_screening_aware_prompt_addition,
                )

                addition, gap_analysis = await get_screening_aware_prompt_addition(
                    db=db,
                    user_id=user_id,
                    conversation_history=state.get("conversation_history", []),
                    current_message=state.get("message", ""),
                    session_id=state.get("session_id"),
                )
                if addition:
                    pkg = sys.modules.get(__package__) if __package__ else None
                    norm_fn = (
                        getattr(pkg, "_normalize_discordance_level", _normalize_discordance_level)
                        if pkg
                        else _normalize_discordance_level
                    )
                    discordance_level = norm_fn(gap_analysis.discordance_level)
                    enhanced_system = f"{system_instruction}\n\n{addition}"
                    state["screening_prompt_addition"] = addition
                    state["discordance_level"] = discordance_level
                    state["discordance_reason"] = gap_analysis.discordance_reason
                    logger.debug(
                        "Screening awareness added for user %s: probe=%s",
                        user_id,
                        (
                            gap_analysis.suggested_probe.dimension.value
                            if gap_analysis and gap_analysis.suggested_probe
                            else "none"
                        ),
                    )
            except Exception as exc:
                logger.warning("Screening awareness failed (non-blocking): %s", exc)

    if personal_memory_block:
        enhanced_system = f"{enhanced_system}\n\n{personal_memory_block}"

    recent_history = (state.get("conversation_history") or [])[-(_MAX_HISTORY_TURNS * 2):]
    history_payload = [
        {"role": h.get("role", "user"), "content": h.get("content", "")}
        for h in recent_history
    ] + [{"role": "user", "content": state.get("message", "")}]

    chat_request = ChatRequest(
        google_sub=str(state.get("user_id", 0)),
        session_id=state.get("session_id", "unknown_session"),
        conversation_id=state.get("conversation_id") or "unknown_conversation",
        message=state.get("message", ""),
        history=state.get("conversation_history", []),
        model=preferred_model,
        temperature=0.7,
    )

    response_text, tool_calls = await generate_with_tools(
        history=history_payload,
        system_prompt=enhanced_system,
        request=chat_request,
        db=db,
        user_id=state.get("user_id", 0),
        user_role=normalized_role,
        stream_callback=stream_callback,
        max_tool_iterations=_tool_iterations_for_intent(
            state.get("sta_context", {}).get("intent") or "unknown"
        ),
        execution_id=execution_id,
    )

    safety = enforce_response_safety(
        response_text,
        risk_level=state.get("immediate_risk_level"),
        needs_cma_escalation=bool(state.get("needs_cma_escalation")),
        user_role=normalized_role,
    )
    if safety.modified:
        logger.warning(
            "Response safety guardrail modified direct response: reasons=%s blocked=%s appended_hotline=%s",
            safety.reasons,
            safety.blocked_harmful,
            safety.appended_hotline,
        )
        response_text = safety.text
        if safety.appended_hotline and stream_callback is not None:
            try:
                cb_res = stream_callback(f"\n\n{CRISIS_HOTLINE_APPENDIX}")
                if inspect.isawaitable(cb_res):
                    await cb_res
            except Exception as cb_exc:
                logger.warning("Failed to stream safety hotline appendix: %s", cb_exc)

    return _DirectResponseResult(
        response_text=response_text,
        tool_calls=tool_calls or [],
        response_source="aika_react_tools" if tool_calls else "aika_direct",
        preferred_model=preferred_model,
    )
