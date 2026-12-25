"""LLM routing call and decision audit persistence helpers."""
from __future__ import annotations

import logging
from typing import Any, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graph_state import AikaOrchestratorState

from .parsing import _DECISION_JSON_SCHEMA, _DECISION_SYSTEM_PROMPT

logger = logging.getLogger(__name__)


async def _call_decision_llm(
    decision_prompt: str,
    preferred_model: str,
) -> str:
    """Call the configured LLM for routing decision and return raw text."""
    from app.core.llm import generate_response

    return await generate_response(
        history=[{"role": "user", "content": decision_prompt}],
        model="gemini_google",
        temperature=0.3,
        max_tokens=512,
        system_prompt=_DECISION_SYSTEM_PROMPT,
        preferred_gemini_model=preferred_model,
        json_mode=True,
        json_schema=_DECISION_JSON_SCHEMA,
    )


async def _record_decision_audit(
    db: AsyncSession,
    state: AikaOrchestratorState,
    raw_decision: dict[str, Any],
) -> Optional[int]:
    """Persist a decision audit event and return the event ID (or None on failure)."""
    try:
        from app.domains.mental_health.services.agent_decision_audit_service import (
            record_aika_decision_event,
        )

        event = await record_aika_decision_event(db, state, raw_decision=raw_decision)
        return int(event.id)
    except Exception as exc:
        logger.warning("Decision audit persistence failed (non-blocking): %s", exc)
        return None
