"""Event bus subscription registration for SSE alert broadcasting."""
from __future__ import annotations

import logging

from app.services.event_bus import EventType, get_event_bus

logger = logging.getLogger(__name__)


async def initialize_event_subscriptions() -> None:
    """Initialize all event bus subscriptions for SSE broadcasting.

    This should be called during application startup to set up all
    event handlers that broadcast to SSE clients.
    """
    import app.services.event_sse_bridge as _pkg

    try:
        bus = get_event_bus()

        await bus.subscribe(EventType.CASE_ASSIGNED, _pkg.handle_case_assigned_event)
        await bus.subscribe(EventType.CASE_CREATED, _pkg.handle_case_created_event)
        await bus.subscribe(EventType.SLA_BREACH, _pkg.handle_sla_breach_event)
        await bus.subscribe(EventType.IA_REPORT_GENERATED, _pkg.handle_ia_report_generated_event)
        await bus.subscribe(EventType.CASE_STATUS_CHANGED, _pkg.handle_case_status_changed_event)
        await bus.subscribe(EventType.HIGH_RISK_DETECTED, _pkg.handle_high_risk_detected_event)
        await bus.subscribe(EventType.CRITICAL_RISK_DETECTED, _pkg.handle_critical_risk_detected_event)

        logger.info("✅ Event bus subscriptions initialized for SSE broadcasting")
        logger.info(f"   - Subscribed to {EventType.CASE_ASSIGNED.value}")
        logger.info(f"   - Subscribed to {EventType.CASE_CREATED.value}")
        logger.info(f"   - Subscribed to {EventType.SLA_BREACH.value}")
        logger.info(f"   - Subscribed to {EventType.IA_REPORT_GENERATED.value}")
        logger.info(f"   - Subscribed to {EventType.CASE_STATUS_CHANGED.value}")
        logger.info(f"   - Subscribed to {EventType.HIGH_RISK_DETECTED.value}")
        logger.info(f"   - Subscribed to {EventType.CRITICAL_RISK_DETECTED.value}")

    except Exception as e:
        logger.error(f"Failed to initialize event subscriptions: {e}", exc_info=True)
        raise
