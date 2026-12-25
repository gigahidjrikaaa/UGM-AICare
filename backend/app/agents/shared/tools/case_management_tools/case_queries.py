"""Case detail and per-user case history tools."""
from __future__ import annotations

import logging
from typing import Any, Dict, Optional

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.agents.shared.tools.registry import register_tool
from app.domains.mental_health.models import (
    Case,
    CaseSeverityEnum,
    CaseStatusEnum,
    Conversation,
    Counselor,
)
from app.models import User

from .helpers import MAX_CASES, _normalize_case_status, _to_user_hash_candidates

logger = logging.getLogger(__name__)


@register_tool(
    name="get_case_details",
    description=(
        "Get details of a specific clinical case including severity, status, "
        "timeline, and — for the assigned counselor — the patient's contact "
        "details. HIGHLY SENSITIVE."
    ),
    parameters={
        "type": "object",
        "properties": {
            "case_id": {
                "type": "string",
                "description": "Case ID",
            }
        },
        "required": ["case_id"],
    },
    category="case_management",
    requires_db=True,
    requires_user_id=True,  # injected requester id: gates patient identity
)
async def get_case_details(
    db: AsyncSession,
    case_id: str,
    user_id: Optional[int] = None,
    **kwargs,
) -> Dict[str, Any]:
    """
    Get details of a specific case.

    Returns case information, status, severity, and timeline.
    HIGHLY SENSITIVE - clinical case data.
    """
    try:
        query = select(Case).where(Case.id == case_id)
        result = await db.execute(query)
        case = result.scalar_one_or_none()

        if not case:
            logger.warning(f"⚠️ Case {case_id} not found")
            return {
                "success": False,
                "error": f"Case {case_id} not found",
                "case_id": case_id,
            }

        logger.info(f"✅ Retrieved case details for {case_id}")

        # Patient identity: resolved ONLY for the assigned counselor (via the
        # injected requester id — never a model-supplied argument). Identity
        # joins through case.session_id / conversation_id -> Conversation.user_id.
        patient_block: Dict[str, Any] = {"patient": None}
        if user_id is not None:
            counselor = (
                await db.execute(
                    select(Counselor).where(Counselor.user_id == int(user_id))
                )
            ).scalar_one_or_none()

            is_assignee = (
                counselor is not None
                and case.assigned_to is not None
                and str(case.assigned_to) == str(counselor.id)
            )
            if is_assignee:
                linked_user_id = None
                if case.conversation_id:
                    conv = (
                        await db.execute(
                            select(Conversation.user_id).where(
                                Conversation.id == case.conversation_id
                            )
                        )
                    ).scalar_one_or_none()
                    linked_user_id = conv
                if linked_user_id is None and case.session_id:
                    conv = (
                        await db.execute(
                            select(Conversation.user_id)
                            .where(Conversation.session_id == case.session_id)
                            .order_by(Conversation.timestamp.desc())
                            .limit(1)
                        )
                    ).scalar_one_or_none()
                    linked_user_id = conv

                if linked_user_id is not None:
                    patient = (
                        await db.execute(
                            select(User)
                            .options(joinedload(User.profile))
                            .where(User.id == int(linked_user_id))
                        )
                    ).scalar_one_or_none()
                    if patient:
                        profile = patient.profile
                        patient_block["patient"] = {
                            "email": patient.email,
                            "phone": (
                                profile.phone or profile.alternate_phone
                                if profile
                                else getattr(patient, "phone", None)
                            ),
                            "telegram_username": (
                                profile.telegram_username if profile else None
                            ),
                            "preferred_name": patient.preferred_name
                            or patient.first_name
                            or patient.name,
                        }
            elif case.assigned_to is not None:
                patient_block["patient_access"] = (
                    "Ditangani counselor lain — detail pasien tidak diizinkan."
                )

        return {
            "success": True,
            "case_id": case_id,
            "user_hash": str(case.user_hash),
            "session_id": case.session_id,
            "conversation_id": case.conversation_id,
            "severity": case.severity.value if isinstance(case.severity, CaseSeverityEnum) else str(case.severity),
            "status": case.status.value if isinstance(case.status, CaseStatusEnum) else str(case.status),
            "summary_redacted": case.summary_redacted,
            "assigned_to": str(case.assigned_to) if case.assigned_to else None,
            "sla_breach_at": case.sla_breach_at.isoformat() if case.sla_breach_at else None,
            "closure_reason": case.closure_reason,
            "created_at": case.created_at.isoformat() if case.created_at else None,
            "updated_at": case.updated_at.isoformat() if case.updated_at else None,
            **patient_block,
        }

    except Exception as e:
        logger.error(f"❌ Error getting case details for {case_id}: {e}")
        return {
            "success": False,
            "error": str(e),
            "case_id": case_id,
        }


@register_tool(
    name="get_user_cases",
    description="Get all cases for a user with optional status filter. Returns case history. HIGHLY SENSITIVE.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "string",
                "description": "User ID",
            },
            "status": {
                "type": "string",
                "description": "Optional status filter (new, in_progress, waiting, resolved, closed)",
                "enum": ["new", "in_progress", "waiting", "resolved", "closed"],
            },
            "limit": {
                "type": "integer",
                "description": "Maximum number of cases to return (default 20, max 20)",
                "default": 20,
            },
        },
        "required": ["user_id"],
    },
    category="case_management",
    requires_db=True,
    requires_user_id=False,
)
async def get_user_cases(
    db: AsyncSession,
    user_id: str,
    status: Optional[str] = None,
    limit: int = MAX_CASES,
    requester_user_id: Optional[int] = None,
    requester_role: Optional[str] = None,
    **kwargs,
) -> Dict[str, Any]:
    """
    Get all cases for a user.

    Returns list of cases with optional status filter.
    HIGHLY SENSITIVE - clinical case history.
    """
    try:
        from app.domains.mental_health.services.counselor_scope import (
            check_counselor_tool_access,
            tool_access_denied,
        )

        try:
            _target_patient = int(user_id)
        except (TypeError, ValueError):
            _target_patient = None

        _access = await check_counselor_tool_access(
            db, requester_user_id, requester_role, patient_user_id=_target_patient
        )
        if not _access.allowed:
            logger.warning("Tool access denied: get_user_cases (%s)", _access.reason)
            return tool_access_denied(_access.reason)
        if limit > MAX_CASES:
            limit = MAX_CASES
        if limit < 1:
            limit = 1

        user_hash_candidates = _to_user_hash_candidates(user_id)
        if not user_hash_candidates:
            return {
                "success": False,
                "error": "Invalid user_id",
                "user_id": user_id,
            }

        query = select(Case).where(Case.user_hash.in_(user_hash_candidates))
        if status:
            normalized_status = _normalize_case_status(status)
            if normalized_status is None:
                return {
                    "success": False,
                    "error": f"Invalid status filter: {status}",
                    "user_id": user_id,
                }
            query = query.where(Case.status == normalized_status)
        query = query.order_by(desc(Case.created_at)).limit(limit)

        result = await db.execute(query)
        cases = result.scalars().all()

        case_list = []
        for case in cases:
            updated_at_value = None
            if case.updated_at is not None:
                updated_at_value = case.updated_at.isoformat()

            case_list.append({
                "case_id": str(case.id),
                "severity": case.severity.value if isinstance(case.severity, CaseSeverityEnum) else str(case.severity),
                "status": case.status.value if isinstance(case.status, CaseStatusEnum) else str(case.status),
                "summary_redacted": case.summary_redacted,
                "assigned_to": str(case.assigned_to) if case.assigned_to else None,
                "session_id": case.session_id,
                "conversation_id": case.conversation_id,
                "created_at": case.created_at.isoformat() if case.created_at else None,
                "updated_at": updated_at_value,
            })

        logger.info(f"✅ Retrieved {len(case_list)} cases for user {user_id}")

        return {
            "success": True,
            "user_id": user_id,
            "status_filter": status,
            "total_cases": len(case_list),
            "cases": case_list,
        }

    except Exception as e:
        logger.error(f"❌ Error getting cases for user {user_id}: {e}")
        return {
            "success": False,
            "error": str(e),
            "user_id": user_id,
        }
