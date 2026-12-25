"""Preload phase: role verification, tracking setup, memory preload, and agent lookup."""
from __future__ import annotations

import hashlib
import logging
from dataclasses import dataclass
from datetime import datetime
from typing import Any, Dict, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.aika_orchestrator_graph import get_aika_agent as _default_get_aika_agent
from app.agents.execution_tracker import execution_tracker as _default_execution_tracker
from app.core.redaction import sanitize_text
from app.core.role_utils import normalize_role as _normalize_role
from app.domains.mental_health.schemas.chat import AikaRequest
from app.models import User
from app.services.ai_memory_facts_service import (
    list_user_fact_texts_for_agent as _default_list_user_fact_texts,
)

from .events import pkg_attr

logger = logging.getLogger(__name__)


@dataclass
class PreparedStreamContext:
    """Validated context and initial state needed before running the graph stream."""

    execution_id: str
    user_hash: str
    server_role: str
    session_id: str
    initial_state: Dict[str, Any]
    aika_agent: Any
    error_event: Optional[Dict[str, Any]] = None


async def prepare_stream_context(
    *,
    request: AikaRequest,
    current_user: User,
    db: AsyncSession,
    request_id: str | None,
) -> PreparedStreamContext:
    """Redact tracking input, start tracker, load user facts, verify role, and fetch agent."""
    tracker = pkg_attr("execution_tracker", _default_execution_tracker)
    list_facts_fn = pkg_attr("list_user_fact_texts_for_agent", _default_list_user_fact_texts)
    get_agent_fn = pkg_attr("get_aika_agent", _default_get_aika_agent)

    redacted_tracking_message, _ = sanitize_text(request.message or "")
    execution_id = tracker.start_execution(
        graph_id="aika_unified_graph",
        agent_name="aika",
        input_data={"message": redacted_tracking_message, "role": request.role},
    )

    user_hash = hashlib.sha256(f"user_{current_user.id}".encode()).hexdigest()[:16]
    remembered_facts = await list_facts_fn(db, current_user, limit=20)

    requested_role = (request.role or "").strip().lower()
    server_role = _normalize_role(current_user.role)
    if (
        requested_role
        and requested_role not in {"", "auto"}
        and _normalize_role(requested_role) != server_role
    ):
        logger.warning(
            "Role claim mismatch for user %s: claimed=%r, authenticated=%r",
            current_user.id,
            requested_role,
            server_role,
        )
        return PreparedStreamContext(
            execution_id=execution_id,
            user_hash=user_hash,
            server_role=server_role,
            session_id=request.session_id or "",
            initial_state={},
            aika_agent=None,
            error_event={
                "type": "error",
                "message": "Peran yang dikirim tidak sesuai dengan akun kamu. Coba muat ulang halaman.",
            },
        )

    session_id = request.session_id or f"sess_{current_user.id}_{int(datetime.now().timestamp())}"
    initial_state: Dict[str, Any] = {
        "user_id": current_user.id,
        "user_role": server_role,
        "user_hash": user_hash,
        "message": request.message,
        "conversation_history": request.conversation_history or [],
        "session_id": session_id,
        "personal_context": {
            "remembered_facts": remembered_facts,
        },
        "execution_id": execution_id,
        "request_id": request_id,
        "execution_path": [],
        "agents_invoked": [],
        "errors": [],
        "preferred_model": request.preferred_model,
    }

    aika_agent = get_agent_fn()
    if aika_agent is None:
        raise RuntimeError(
            "Aika agent is not initialised yet. "
            "The FastAPI lifespan startup may still be in progress."
        )

    return PreparedStreamContext(
        execution_id=execution_id,
        user_hash=user_hash,
        server_role=server_role,
        session_id=session_id,
        initial_state=initial_state,
        aika_agent=aika_agent,
    )
