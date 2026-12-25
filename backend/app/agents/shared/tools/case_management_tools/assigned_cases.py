"""Counselor-scoped assigned caseload listing tool."""
from __future__ import annotations

import logging
from typing import Any, Dict, Optional

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.agents.shared.tools.registry import register_tool
from app.domains.mental_health.models import Case, Conversation, Counselor
from app.models import User

from .helpers import _normalize_case_status

logger = logging.getLogger(__name__)


@register_tool(
    name="get_my_assigned_cases",
    description=(
        "List the clinical cases currently assigned to YOU (the requesting "
        "counselor), with patient contact details for each. Call this when a "
        "counselor asks about 'kasus saya', 'kasus yang ditugaskan', "
        "'pasien saya', or wants an overview of their workload. The "
        "assignment filter uses the requester's own identity and cannot be "
        "changed from the model side. HIGHLY SENSITIVE."
    ),
    parameters={
        "type": "object",
        "properties": {
            "status": {
                "type": "string",
                "description": "Optional status filter: new, in_progress, waiting, resolved, closed",
            },
            "limit": {
                "type": "integer",
                "description": "Max cases to return (default 10, max 20)",
            },
        },
        "required": [],
    },
    category="case_management",
    requires_db=True,
    requires_user_id=True,  # injected requester id — never model-supplied
)
async def get_my_assigned_cases(
    db: AsyncSession,
    user_id: Optional[int] = None,
    status: Optional[str] = None,
    limit: int = 10,
    **kwargs,
) -> Dict[str, Any]:
    """List cases assigned to the requesting counselor, with patient details.

    Patient identity is resolved the same way the counselor console does it:
    case.session_id / conversation_id -> Conversation.user_id -> User (+profile).
    The counselor sees real contact details because the assignment check
    guarantees the requester owns these cases.
    """
    limit = max(1, min(int(limit or 10), 20))

    try:
        if user_id is None:
            return {"success": False, "error": "Requester identity unavailable"}

        counselor = (
            await db.execute(
                select(Counselor).where(Counselor.user_id == int(user_id))
            )
        ).scalar_one_or_none()
        if counselor is None:
            return {
                "success": True,
                "cases": [],
                "total_cases": 0,
                "note": "Akun ini belum memiliki profil counselor (Counselor).",
            }

        query = (
            select(Case)
            .where(Case.assigned_to == str(counselor.id))
            .order_by(Case.created_at.desc())
            .limit(limit)
        )
        status_enum = _normalize_case_status(status)
        if status_enum is not None:
            query = query.where(Case.status == status_enum)

        cases = (await db.execute(query)).scalars().all()

        # Resolve patient identity via Conversation -> User (console pattern).
        conversation_ids = {c.conversation_id for c in cases if c.conversation_id}
        session_ids = {c.session_id for c in cases if c.session_id}

        user_by_conversation: dict[int, int] = {}
        user_by_session: dict[str, int] = {}
        if conversation_ids or session_ids:
            filters = []
            if conversation_ids:
                filters.append(Conversation.id.in_(conversation_ids))
            if session_ids:
                filters.append(Conversation.session_id.in_(session_ids))
            conv_rows = (
                await db.execute(
                    select(Conversation.id, Conversation.user_id, Conversation.session_id).where(
                        or_(*filters)
                    )
                )
            ).all()
            for conv_id, owner_id, sess_id in conv_rows:
                if conv_id is not None:
                    user_by_conversation[int(conv_id)] = int(owner_id)
                if sess_id:
                    user_by_session[str(sess_id)] = int(owner_id)

        linked_user_ids = set(user_by_conversation.values()) | set(user_by_session.values())
        users_by_id: dict[int, Any] = {}
        if linked_user_ids:
            user_rows = (
                await db.execute(
                    select(User)
                    .options(joinedload(User.profile))
                    .where(User.id.in_(linked_user_ids))
                )
            ).scalars().all()
            users_by_id = {u.id: u for u in user_rows}

        payload = []
        for case in cases:
            linked_user_id = None
            if case.conversation_id and int(case.conversation_id) in user_by_conversation:
                linked_user_id = user_by_conversation[int(case.conversation_id)]
            elif case.session_id and str(case.session_id) in user_by_session:
                linked_user_id = user_by_session[str(case.session_id)]

            patient_user = users_by_id.get(linked_user_id) if linked_user_id else None
            profile = getattr(patient_user, "profile", None)

            payload.append({
                "case_id": str(case.id),
                "status": case.status.value if hasattr(case.status, "value") else str(case.status),
                "severity": case.severity.value if hasattr(case.severity, "value") else str(case.severity),
                "created_at": case.created_at.isoformat() if case.created_at else None,
                "summary_redacted": case.summary_redacted,
                "session_id": case.session_id,
                "conversation_id": case.conversation_id,
                "patient": {
                    "email": patient_user.email if patient_user else None,
                    "preferred_name": (
                        patient_user.preferred_name
                        or patient_user.first_name
                        or patient_user.name
                        if patient_user
                        else None
                    ),
                    "phone": (
                        profile.phone or profile.alternate_phone
                        if profile
                        else getattr(patient_user, "phone", None)
                    ),
                    "telegram_username": profile.telegram_username if profile else None,
                },
            })

        logger.info("✅ get_my_assigned_cases: %d case(s) for counselor user %s", len(payload), user_id)
        return {
            "success": True,
            "total_cases": len(payload),
            "cases": payload,
        }

    except Exception as e:
        logger.error("❌ Error listing assigned cases: %s", e)
        return {"success": False, "error": str(e)}
