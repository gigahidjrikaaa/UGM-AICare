"""Event bus integration for SSE alerts broadcasting."""
from __future__ import annotations

from app.database import AsyncSessionLocal
from app.services.event_bus import Event, EventType, get_event_bus
from app.services.sse_broadcaster import get_broadcaster

from .handlers import (
    handle_case_assigned_event,
    handle_case_created_event,
    handle_case_status_changed_event,
    handle_critical_risk_detected_event,
    handle_high_risk_detected_event,
    handle_ia_report_generated_event,
    handle_sla_breach_event,
)
from .recipients import (
    _create_counselor_alert,
    _resolve_recipient_user_ids,
    create_user_risk_counselor_alert,
    resolve_counselors_for_user,
)
from .subscriptions import initialize_event_subscriptions

__all__ = [
    "AsyncSessionLocal",
    "Event",
    "EventType",
    "_create_counselor_alert",
    "_resolve_recipient_user_ids",
    "create_user_risk_counselor_alert",
    "get_broadcaster",
    "get_event_bus",
    "handle_case_assigned_event",
    "handle_case_created_event",
    "handle_case_status_changed_event",
    "handle_critical_risk_detected_event",
    "handle_high_risk_detected_event",
    "handle_ia_report_generated_event",
    "handle_sla_breach_event",
    "initialize_event_subscriptions",
    "resolve_counselors_for_user",
]
