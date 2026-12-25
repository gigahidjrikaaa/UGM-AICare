"""Counselor routes for self-management."""

from __future__ import annotations

from fastapi import APIRouter

from app.domains.mental_health.routes.counselor_emails import (
    email_router as _counselor_email_router,
)

from .agent_decisions import (
    get_counselor_unread_alert_stats,
    list_counselor_agent_decisions,
    list_counselor_alerts,
    mark_counselor_alert_seen,
    router as agent_decisions_router,
)
from .appointments import (
    get_my_appointment_count,
    get_my_appointments,
    get_single_appointment,
    get_today_appointments,
    router as appointments_router,
    update_counselor_appointment,
    update_counselor_appointment_status,
)
from .case_assessments import (
    get_case_assessments,
    get_case_latest_attestation,
    router as case_assessments_router,
)
from .case_notes import (
    add_my_case_note,
    list_all_my_notes,
    list_my_case_notes,
    router as case_notes_router,
)
from .cases import (
    get_my_case_stats,
    get_my_cases,
    router as cases_router,
)
from .case_mutations import (
    router as case_mutations_router,
    update_my_case_status,
)
from .conversations import (
    get_counselor_conversation_session_detail,
    get_counselor_conversation_stats,
    list_counselor_conversation_sessions,
    router as conversations_router,
)
from .exports import (
    export_counselor_session_csv,
    export_counselor_session_text,
    export_counselor_sessions_csv,
    router as exports_router,
)
from .helpers import (
    _build_explorer_url,
    _counselor_audience_filter,
    _get_counselor_conversation_scope,
    _resolve_user_ids_for_hash,
    _to_int,
    _to_str,
    get_counselor_profile,
    require_counselor,
)
from .patients import (
    get_patient_progress,
    get_patient_trajectory,
    list_patient_treatment_plans,
    router as patients_router,
)
from .profile_stats import (
    get_my_dashboard_stats,
    get_my_profile,
    router as profile_stats_router,
    toggle_my_availability,
    update_my_profile,
)
from .schemas import (
    CounselorAgentDecisionItem,
    CounselorAgentDecisionListResponse,
    CounselorAlertListResponse,
    CounselorAlertSchema,
    CounselorCaseAttestationResponse,
    CounselorCaseStatusUpdate,
    CounselorNoteCreate,
)

router = APIRouter(prefix="/counselor", tags=["Counselor"])
router.include_router(_counselor_email_router)
router.include_router(agent_decisions_router)
router.include_router(case_assessments_router)
router.include_router(patients_router)
router.include_router(profile_stats_router)
router.include_router(appointments_router)
router.include_router(conversations_router)
router.include_router(exports_router)
router.include_router(cases_router)
router.include_router(case_mutations_router)
router.include_router(case_notes_router)

__all__ = [
    "CounselorAgentDecisionItem",
    "CounselorAgentDecisionListResponse",
    "CounselorAlertListResponse",
    "CounselorAlertSchema",
    "CounselorCaseAttestationResponse",
    "CounselorCaseStatusUpdate",
    "CounselorNoteCreate",
    "_build_explorer_url",
    "_counselor_audience_filter",
    "_counselor_email_router",
    "_get_counselor_conversation_scope",
    "_resolve_user_ids_for_hash",
    "_to_int",
    "_to_str",
    "add_my_case_note",
    "export_counselor_session_csv",
    "export_counselor_session_text",
    "export_counselor_sessions_csv",
    "get_case_assessments",
    "get_case_latest_attestation",
    "get_counselor_conversation_session_detail",
    "get_counselor_conversation_stats",
    "get_counselor_profile",
    "get_counselor_unread_alert_stats",
    "get_my_appointment_count",
    "get_my_appointments",
    "get_my_case_stats",
    "get_my_cases",
    "get_my_dashboard_stats",
    "get_my_profile",
    "get_patient_progress",
    "get_patient_trajectory",
    "get_single_appointment",
    "get_today_appointments",
    "list_all_my_notes",
    "list_counselor_agent_decisions",
    "list_counselor_alerts",
    "list_counselor_conversation_sessions",
    "list_my_case_notes",
    "list_patient_treatment_plans",
    "mark_counselor_alert_seen",
    "require_counselor",
    "router",
    "toggle_my_availability",
    "update_counselor_appointment",
    "update_counselor_appointment_status",
    "update_my_case_status",
    "update_my_profile",
]
