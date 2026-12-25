"""Autopilot policy evaluation and conversation-end STA enqueueing."""
from __future__ import annotations

import hashlib
import logging
import sys
import time
from datetime import datetime
from typing import Any, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graph_state import AikaOrchestratorState

from .fallbacks import _AUTOPILOT_DENIED_RESPONSE
from .parsing import _detect_conversation_end

logger = logging.getLogger(__name__)


async def _maybe_enqueue_conversation_end_sta(
    state: dict[str, Any],
    db: AsyncSession,
    current_message: str,
    *,
    recompute: bool = True,
) -> None:
    """Detect conversation end and enqueue the durable STA analysis."""
    pkg = sys.modules.get(__package__) if __package__ else None
    detect_end_fn = (
        getattr(pkg, "_detect_conversation_end", _detect_conversation_end)
        if pkg
        else _detect_conversation_end
    )

    if recompute or state.get("conversation_ended") is None:
        now_ts = time.time()
        state["conversation_ended"] = detect_end_fn(
            current_message,
            state.get("last_message_timestamp"),
            now_ts,
        )
        state["last_message_timestamp"] = now_ts

    if not state.get("conversation_ended", False) or state.get(
        "sta_analysis_completed", False
    ):
        return

    logger.info(
        "Conversation ended — enqueueing durable STA analysis (includes screening)."
    )
    from app.domains.mental_health.models.autopilot_actions import (
        AutopilotActionType,
    )
    from app.domains.mental_health.services.autopilot_action_service import (
        build_idempotency_key,
        enqueue_action,
    )

    queue_key = (
        state.get("conversation_id")
        or state.get("session_id")
        or f"msg:{hashlib.sha256(str(state.get('message') or '').encode('utf-8')).hexdigest()[:16]}"
    )
    started_at = state.get("started_at")
    await enqueue_action(
        db,
        action_type=AutopilotActionType.sta_conversation_analysis,
        risk_level=str(state.get("immediate_risk_level") or "none"),
        idempotency_key=build_idempotency_key(
            f"sta-analysis:{queue_key}:{state.get('user_id')}"
        ),
        payload_json={
            "conversation_id": state.get("conversation_id"),
            "user_id": state.get("user_id"),
            "session_id": state.get("session_id"),
            "message": state.get("message"),
            "conversation_history": (state.get("conversation_history") or [])[-40:],
            "personal_context": state.get("personal_context") or {},
            "preferred_model": state.get("preferred_model"),
            "started_at_ts": (
                started_at.timestamp()
                if isinstance(started_at, datetime)
                else None
            ),
        },
        commit=True,
    )


async def _evaluate_autopilot_policy(
    state: AikaOrchestratorState,
    normalized_role: str,
    db: AsyncSession,
) -> dict[str, Any]:
    """Evaluate the autopilot policy and enqueue an action when applicable."""
    from app.services.autopilot_policy import get_bool as get_policy_bool

    is_enabled = await get_policy_bool("AUTOPILOT_ENABLED", True)
    if not is_enabled:
        return {}

    try:
        from app.domains.mental_health.models.autopilot_actions import AutopilotActionType
        from app.domains.mental_health.services.autopilot_policy_engine import (
            evaluate_action_policy,
        )
        from app.domains.mental_health.services.autopilot_action_service import (
            build_idempotency_key,
            enqueue_action,
        )
        from app.services.compliance_service import record_audit_event

        next_step = str(state.get("sta_context", {}).get("next_step") or "").lower()
        candidate: Optional[AutopilotActionType] = None
        if normalized_role == "user":
            if next_step == "cma":
                candidate = AutopilotActionType.create_case
            elif next_step == "tca":
                candidate = AutopilotActionType.create_checkin

        if candidate is None:
            return {}

        policy_result = evaluate_action_policy(
            risk_level=str(state.get("immediate_risk_level") or "none"),
            action_type=candidate,
            context={
                "intent": state.get("sta_context", {}).get("intent"),
                "next_step": state.get("sta_context", {}).get("next_step"),
                "user_role": normalized_role,
                "session_id": state.get("session_id"),
            },
        )

        idempotency_key = build_idempotency_key(
            f"{candidate.value}:{state.get('user_id')}:{state.get('session_id')}"
            f":{state.get('immediate_risk_level')}:{str(state.get('message') or '')[:160]}"
        )

        action = await enqueue_action(
            db,
            action_type=candidate,
            risk_level=str(state.get("immediate_risk_level") or "none"),
            idempotency_key=idempotency_key,
            payload_json={
                "user_id": state.get("user_id"),
                "user_hash": state.get("user_hash"),
                "session_id": state.get("session_id"),
                "intent": state.get("sta_context", {}).get("intent"),
                "next_step": state.get("sta_context", {}).get("next_step"),
                "risk_level": state.get("immediate_risk_level"),
                "reasoning": state.get("agent_reasoning"),
            },
            commit=True,
        )

        patches: dict[str, Any] = {
            "autopilot_action_id": action.id,
            "autopilot_action_type": candidate.value,
            "autopilot_policy_decision": policy_result.decision.value,
        }

        if policy_result.decision.value == "deny":
            patches.update({
                "needs_agents": False,
                "next_step": "none",
                "needs_cma_escalation": False,
                "aika_direct_response": _AUTOPILOT_DENIED_RESPONSE,
            })
            await record_audit_event(
                db,
                actor_id=state.get("user_id"),
                actor_role=normalized_role,
                action="autopilot.action_denied",
                entity_type="autopilot_action",
                entity_id=str(action.id),
                extra_data={
                    "action_type": candidate.value,
                    "risk_level": state.get("immediate_risk_level"),
                    "rationale": policy_result.rationale,
                },
            )
            await db.commit()

        return patches

    except Exception as exc:
        logger.warning(
            "Autopilot policy integration failed (non-blocking): %s", exc, exc_info=True
        )
        return {}
