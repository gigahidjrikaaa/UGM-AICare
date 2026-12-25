"""Risk assessment history, active safety cases, and current risk check tools."""
from __future__ import annotations

import logging
from datetime import datetime
from typing import Any, Dict, Optional

from sqlalchemy import and_, desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.shared.tools.registry import register_tool
from app.domains.mental_health.models import (
    Case,
    CaseSeverityEnum,
    CaseStatusEnum,
    TriageAssessment,
)

from .helpers import (
    MAX_ASSESSMENTS,
    MAX_CASES,
    _coerce_user_id_int,
    _to_user_hash_candidates,
)

logger = logging.getLogger(__name__)


@register_tool(
    name="get_risk_assessment_history",
    description="Get user's risk assessment history from Safety Triage Agent. Returns recent risk classifications and concerns. SENSITIVE DATA.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "string",
                "description": "User ID to get risk history for",
            },
            "limit": {
                "type": "integer",
                "description": "Maximum number of assessments to return (default 10, max 10)",
                "default": 10,
            },
        },
        "required": ["user_id"],
    },
    category="safety",
    requires_db=True,
    requires_user_id=False,
)
async def get_risk_assessment_history(
    db: AsyncSession,
    user_id: str,
    limit: int = MAX_ASSESSMENTS,
    requester_user_id: Optional[int] = None,
    requester_role: Optional[str] = None,
    **kwargs,
) -> Dict[str, Any]:
    """
    Get user's risk assessment history from Safety Triage Agent.

    Returns recent risk classifications, concerns detected, and timestamps.
    SENSITIVE DATA - requires consent check.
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
            logger.warning("Tool access denied: get_risk_assessment_history (%s)", _access.reason)
            return tool_access_denied(_access.reason)
        normalized_user_id = _coerce_user_id_int(user_id)
        if normalized_user_id is None:
            return {
                "success": False,
                "error": "Invalid user_id",
                "user_id": user_id,
            }

        if limit > MAX_ASSESSMENTS:
            limit = MAX_ASSESSMENTS

        query = (
            select(TriageAssessment)
            .where(TriageAssessment.user_id == normalized_user_id)
            .order_by(desc(TriageAssessment.created_at))
            .limit(limit)
        )

        result = await db.execute(query)
        assessments = result.scalars().all()

        assessment_list = []
        for assessment in assessments:
            assessment_list.append({
                "assessment_id": str(assessment.id),
                "conversation_id": str(assessment.conversation_id) if assessment.conversation_id else None,
                "risk_score": assessment.risk_score,
                "confidence_score": assessment.confidence_score,
                "severity_level": assessment.severity_level,
                "risk_factors": assessment.risk_factors or [],
                "recommended_action": assessment.recommended_action,
                "created_at": assessment.created_at.isoformat(),
            })

        logger.info(f"✅ Retrieved {len(assessment_list)} risk assessments for user {user_id}")

        return {
            "success": True,
            "user_id": user_id,
            "total_assessments": len(assessment_list),
            "assessments": assessment_list,
        }

    except Exception as e:
        logger.error(f"❌ Error getting risk assessment history for user {user_id}: {e}")
        return {
            "success": False,
            "error": str(e),
            "user_id": user_id,
        }


@register_tool(
    name="get_active_safety_cases",
    description="Get user's active crisis cases managed by Case Management Agent. Returns open cases requiring follow-up. HIGHLY SENSITIVE.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "string",
                "description": "User ID to get active cases for",
            },
            "limit": {
                "type": "integer",
                "description": "Maximum number of cases to return (default 5, max 5)",
                "default": 5,
            },
        },
        "required": ["user_id"],
    },
    category="safety",
    requires_db=True,
    requires_user_id=False,
)
async def get_active_safety_cases(
    db: AsyncSession,
    user_id: str,
    limit: int = MAX_CASES,
    requester_user_id: Optional[int] = None,
    requester_role: Optional[str] = None,
    **kwargs,
) -> Dict[str, Any]:
    """
    Get user's active crisis cases managed by Case Management Agent.

    Returns open cases requiring follow-up or intervention.
    HIGHLY SENSITIVE - safety-critical data.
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
            logger.warning("Tool access denied: get_active_safety_cases (%s)", _access.reason)
            return tool_access_denied(_access.reason)
        if limit > MAX_CASES:
            limit = MAX_CASES

        user_hash_candidates = _to_user_hash_candidates(user_id)
        if not user_hash_candidates:
            return {
                "success": False,
                "error": "Invalid user_id",
                "user_id": user_id,
            }

        query = (
            select(Case)
            .where(
                and_(
                    Case.user_hash.in_(user_hash_candidates),
                    Case.status.in_([CaseStatusEnum.new, CaseStatusEnum.in_progress, CaseStatusEnum.waiting]),
                )
            )
            .order_by(desc(Case.created_at))
            .limit(limit)
        )

        result = await db.execute(query)
        cases = result.scalars().all()

        case_list = []
        for case in cases:
            updated_at_str = None
            if case.updated_at is not None:
                updated_at_str = case.updated_at.isoformat()

            case_list.append({
                "case_id": str(case.id),
                "severity": case.severity.value if isinstance(case.severity, CaseSeverityEnum) else str(case.severity),
                "status": case.status.value if isinstance(case.status, CaseStatusEnum) else str(case.status),
                "summary_redacted": case.summary_redacted,
                "assigned_to": str(case.assigned_to) if case.assigned_to else None,
                "session_id": case.session_id,
                "conversation_id": case.conversation_id,
                "created_at": case.created_at.isoformat(),
                "updated_at": updated_at_str,
            })

        logger.info(f"✅ Retrieved {len(case_list)} active safety cases for user {user_id}")

        return {
            "success": True,
            "user_id": user_id,
            "total_cases": len(case_list),
            "cases": case_list,
        }

    except Exception as e:
        logger.error(f"❌ Error getting active safety cases for user {user_id}: {e}")
        return {
            "success": False,
            "error": str(e),
            "user_id": user_id,
        }


@register_tool(
    name="check_risk_level",
    description="Get user's current risk level from most recent assessment. Returns latest risk classification. SENSITIVE DATA.",
    parameters={
        "type": "object",
        "properties": {
            "user_id": {
                "type": "string",
                "description": "User ID to check risk level for",
            }
        },
        "required": ["user_id"],
    },
    category="safety",
    requires_db=True,
    requires_user_id=False,
)
async def check_risk_level(
    db: AsyncSession,
    user_id: str,
    **kwargs,
) -> Dict[str, Any]:
    """
    Get user's current risk level from most recent assessment.

    Returns latest risk classification and whether intervention is needed.
    SENSITIVE DATA - safety monitoring.
    """
    try:
        normalized_user_id = _coerce_user_id_int(user_id)
        if normalized_user_id is None:
            return {
                "success": False,
                "error": "Invalid user_id",
                "user_id": user_id,
            }

        query = (
            select(TriageAssessment)
            .where(TriageAssessment.user_id == normalized_user_id)
            .order_by(desc(TriageAssessment.created_at))
            .limit(1)
        )

        result = await db.execute(query)
        latest_assessment = result.scalar_one_or_none()

        if not latest_assessment:
            logger.info(f"ℹ️ No risk assessments found for user {user_id}")
            return {
                "success": True,
                "user_id": user_id,
                "has_assessment": False,
                "risk_level": None,
                "message": "No risk assessments available",
            }

        age_hours = (datetime.utcnow() - latest_assessment.created_at).total_seconds() / 3600
        is_recent = age_hours < 24

        logger.info(f"✅ Current risk level for user {user_id}: {latest_assessment.severity_level}")

        return {
            "success": True,
            "user_id": user_id,
            "has_assessment": True,
            "risk_score": latest_assessment.risk_score,
            "confidence_score": latest_assessment.confidence_score,
            "severity_level": latest_assessment.severity_level,
            "risk_factors": latest_assessment.risk_factors or [],
            "recommended_action": latest_assessment.recommended_action,
            "assessment_age_hours": round(age_hours, 1),
            "is_recent": is_recent,
            "assessed_at": latest_assessment.created_at.isoformat(),
        }

    except Exception as e:
        logger.error(f"❌ Error checking risk level for user {user_id}: {e}")
        return {
            "success": False,
            "error": str(e),
            "user_id": user_id,
        }
