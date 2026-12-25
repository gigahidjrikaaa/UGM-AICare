"""LangGraph state machine package for Case Management Agent (CMA)."""
from __future__ import annotations

from typing import Any

from app.agents.execution_tracker import execution_tracker
from app.core.settings import get_settings
from app.domains.mental_health.models import Case, CaseSeverityEnum, CaseStatusEnum
from app.domains.mental_health.models.appointments import Appointment, Counselor
from app.models.system import CaseAssignment
from app.models.user import User as AppUser
from app.services.event_bus import publish_event

from .assignment import auto_assign_node
from .case_nodes import (
    calculate_sla_node,
    create_case_node,
    ingest_escalation_node,
    notify_counsellor_node,
)
from .graph import _build_cma_graph, get_cma_graph
from .scheduling import (
    _find_optimal_appointment_time,
    _select_optimal_counselor,
    schedule_appointment_node,
)

settings = get_settings()


def __getattr__(name: str) -> Any:
    """Lazily expose CMAGraphService without creating a circular import."""
    if name == "CMAGraphService":
        from app.agents.cma.cma_graph_service import CMAGraphService

        return CMAGraphService
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")


__all__ = [
    "AppUser",
    "Appointment",
    "CMAGraphService",
    "Case",
    "CaseAssignment",
    "CaseSeverityEnum",
    "CaseStatusEnum",
    "Counselor",
    "_build_cma_graph",
    "_find_optimal_appointment_time",
    "_select_optimal_counselor",
    "auto_assign_node",
    "calculate_sla_node",
    "create_case_node",
    "execution_tracker",
    "get_cma_graph",
    "ingest_escalation_node",
    "notify_counsellor_node",
    "publish_event",
    "schedule_appointment_node",
    "settings",
]
