"""STA conversation-end analysis background entry point."""
from __future__ import annotations

import logging
import sys
import time
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graph_state import AikaOrchestratorState

from .escalation import _escalate_conversation_if_needed
from .post_turn import _update_screening_profile_from_assessment

logger = logging.getLogger(__name__)


async def trigger_sta_conversation_analysis_background(
    state: AikaOrchestratorState,
    db: AsyncSession,
) -> None:
    """Analyse a finished conversation and persist the risk assessment.

    Runs as a background task so it never blocks the delivered user response.
    Also updates the longitudinal screening profile and opens an escalated case
    when STA recommends CMA intervention.
    """
    if state.get("sta_analysis_completed", False):
        logger.debug("STA analysis already completed for this conversation — skipping.")
        return

    conversation_id = state.get("conversation_id")
    user_id = state.get("user_id")

    try:
        from app.agents.sta.conversation_analyzer import analyze_conversation_risk
        from app.domains.mental_health.models.assessments import ConversationRiskAssessment
        from app.domains.mental_health.services.conversation_assessments import (
            upsert_conversation_assessment,
        )

        force_refresh = bool(state.get("force_sta_reanalysis", False))
        if conversation_id and not force_refresh:
            existing = (
                await db.execute(
                    select(ConversationRiskAssessment).where(
                        ConversationRiskAssessment.conversation_id == conversation_id
                    )
                )
            ).scalars().first()
            if existing:
                logger.info(
                    "STA assessment already exists for conversation %s (id=%s) — skipping.",
                    conversation_id,
                    existing.id,
                )
                return

        logger.info(
            "[BACKGROUND] Starting STA analysis: conversation_id=%s, user_id=%s",
            conversation_id,
            user_id,
        )

        from app.core.llm import DEFAULT_GEMINI_MODEL as _DEFAULT_MODEL

        conversation_start = state.get("started_at")
        start_ts = conversation_start.timestamp() if conversation_start else time.time()

        assessment = await analyze_conversation_risk(
            conversation_history=state.get("conversation_history", []),
            current_message=state.get("message", ""),
            user_context=state.get("personal_context") or {},
            conversation_start_time=start_ts,
            preferred_model=state.get("preferred_model") or _DEFAULT_MODEL,
        )

        if conversation_id:
            record = await upsert_conversation_assessment(
                db,
                conversation_id=conversation_id,
                session_id=state.get("session_id"),
                user_id=user_id,
                assessment=assessment,
                force_refresh=force_refresh,
            )
            logger.info(
                "[BACKGROUND] Assessment stored: id=%s, session_id=%s",
                record.id,
                record.session_id,
            )
        else:
            await db.flush()

        logger.info(
            "[BACKGROUND] STA complete — conversation=%s, user=%s, "
            "risk=%s, trend=%s, cma_recommended=%s, duration=%.0fs",
            conversation_id,
            user_id,
            assessment.overall_risk_level,
            assessment.risk_trend,
            assessment.should_invoke_cma,
            assessment.conversation_duration_seconds,
        )

        pkg = sys.modules.get(__package__) if __package__ else None
        update_fn = (
            getattr(pkg, "_update_screening_profile_from_assessment", _update_screening_profile_from_assessment)
            if pkg
            else _update_screening_profile_from_assessment
        )
        escalate_fn = (
            getattr(pkg, "_escalate_conversation_if_needed", _escalate_conversation_if_needed)
            if pkg
            else _escalate_conversation_if_needed
        )

        if user_id and assessment.screening:
            await update_fn(
                db=db,
                user_id=user_id,
                assessment=assessment,
                session_id=state.get("session_id"),
                conversation_id=conversation_id,
            )

        state["sta_analysis_completed"] = True
        state["conversation_assessment"] = assessment.model_dump()

        if assessment.should_invoke_cma:
            logger.warning(
                "[BACKGROUND] STA recommends CMA escalation for conversation %s: %.200s",
                conversation_id,
                assessment.reasoning,
            )
            await escalate_fn(
                db=db,
                user_id=user_id,
                conversation_id=conversation_id,
                session_id=state.get("session_id"),
                assessment=assessment,
                last_message=state.get("message", ""),
            )

    except Exception as exc:
        logger.error("[BACKGROUND] STA analysis failed: %s", exc, exc_info=True)
