"""Event bus handler functions that broadcast SSE notifications and alerts."""
from __future__ import annotations

import logging
from datetime import datetime

from app.models.alerts import AlertSeverity, AlertType
from app.services.event_bus import Event
from app.services.sse_broadcaster import get_broadcaster

logger = logging.getLogger(__name__)


async def handle_case_assigned_event(event: Event) -> None:
    """Handle CASE_ASSIGNED and create counselor assignment alert."""
    import app.services.event_sse_bridge as _pkg

    try:
        case_id = str(event.data.get("case_id") or "").strip() or None
        assigned_to = str(event.data.get("assigned_to") or "").strip() or None
        is_reassignment = bool(event.data.get("is_reassignment"))

        if not assigned_to:
            return

        recipient_user_ids = await _pkg._resolve_recipient_user_ids(
            assigned_to=assigned_to, case_id=case_id
        )
        if not recipient_user_ids:
            return

        title = "Case Reassigned" if is_reassignment else "New Case Assignment"
        case_label = f"Case #{case_id}" if case_id else "A case"
        message = (
            f"{case_label} has been reassigned to you."
            if is_reassignment
            else f"{case_label} has been assigned to you."
        )

        await _pkg._create_counselor_alert(
            title=title,
            message=message,
            severity=AlertSeverity.HIGH,
            case_id=case_id,
            recipient_user_ids=recipient_user_ids,
            alert_type=AlertType.CASE_UPDATED,
        )

        logger.info("Created counselor assignment alert for case %s", case_id)
    except Exception as exc:
        logger.error("Failed to handle case_assigned event: %s", exc, exc_info=True)


async def handle_case_created_event(event: Event) -> None:
    """Handle CASE_CREATED event and broadcast alert."""
    try:
        broadcaster = get_broadcaster()

        case_id = event.data.get("case_id")
        severity = event.data.get("severity", "medium")
        if severity == "moderate":
            severity = "medium"
        title = event.data.get("title", "New Case Created")

        severity_mapping = {
            "critical": AlertSeverity.CRITICAL,
            "high": AlertSeverity.HIGH,
            "medium": AlertSeverity.MEDIUM,
            "low": AlertSeverity.LOW,
        }
        alert_severity = severity_mapping.get(severity, AlertSeverity.MEDIUM)

        await broadcaster.broadcast(
            event_type="alert_created",
            data={
                "alert_type": AlertType.CASE_CREATED.value,
                "severity": alert_severity.value,
                "title": title,
                "message": f"Case #{case_id} requires attention",
                "link": f"/admin/cases?case_id={case_id}",
                "timestamp": datetime.utcnow().isoformat(),
                "case_id": case_id,
            },
        )

        logger.info(f"Broadcasted case_created alert for case {case_id}")

    except Exception as e:
        logger.error(f"Failed to handle case_created event: {e}", exc_info=True)


async def handle_sla_breach_event(event: Event) -> None:
    """Handle SLA_BREACH event and broadcast critical alert."""
    import app.services.event_sse_bridge as _pkg

    try:
        broadcaster = get_broadcaster()

        case_id = event.data.get("case_id")
        assigned_to = event.data.get("assigned_to", "Unassigned")
        breach_time = event.data.get("breach_time")

        await broadcaster.broadcast(
            event_type="sla_breach",
            data={
                "alert_type": AlertType.SLA_BREACH.value,
                "severity": AlertSeverity.CRITICAL.value,
                "title": "SLA Breach Detected",
                "message": f"Case #{case_id} has breached SLA (Assigned to: {assigned_to})",
                "link": f"/admin/cases?case_id={case_id}",
                "timestamp": datetime.utcnow().isoformat(),
                "case_id": case_id,
                "assigned_to": assigned_to,
                "breach_time": breach_time,
            },
        )

        logger.warning(f"Broadcasted SLA breach alert for case {case_id}")

        recipient_user_ids = await _pkg._resolve_recipient_user_ids(
            assigned_to=assigned_to if assigned_to != "Unassigned" else None,
            case_id=str(case_id) if case_id else None,
        )
        if recipient_user_ids:
            await _pkg._create_counselor_alert(
                title="SLA breach on your case",
                message=(
                    f"Case #{case_id} has breached its response SLA "
                    f"(assigned to: {assigned_to}). Please review it now."
                ),
                severity=AlertSeverity.CRITICAL,
                case_id=str(case_id) if case_id else None,
                recipient_user_ids=recipient_user_ids,
                alert_type=AlertType.SLA_BREACH,
            )
        else:
            logger.warning(
                "SLA breach for case %s has no counselor recipients "
                "(unassigned or orphan profile) — admins notified only.",
                case_id,
            )

    except Exception as e:
        logger.error(f"Failed to handle sla_breach event: {e}", exc_info=True)


async def handle_ia_report_generated_event(event: Event) -> None:
    """Handle IA_REPORT_GENERATED event and broadcast notification."""
    try:
        broadcaster = get_broadcaster()

        report_id = event.data.get("report_id")
        report_type = event.data.get("report_type", "weekly")
        period_start = event.data.get("period_start")
        period_end = event.data.get("period_end")
        high_risk_count = event.data.get("high_risk_count", 0)

        if high_risk_count > 10:
            severity = AlertSeverity.HIGH
        elif high_risk_count > 5:
            severity = AlertSeverity.MEDIUM
        else:
            severity = AlertSeverity.INFO

        await broadcaster.broadcast(
            event_type="ia_report_generated",
            data={
                "alert_type": AlertType.IA_REPORT_GENERATED.value,
                "severity": severity.value,
                "title": f"New {report_type.capitalize()} IA Report",
                "message": f"Insights report generated ({high_risk_count} high-risk cases identified)",
                "link": f"/admin/insights/reports/{report_id}" if report_id else "/admin/insights",
                "timestamp": datetime.utcnow().isoformat(),
                "report_id": report_id,
                "report_type": report_type,
                "period_start": period_start,
                "period_end": period_end,
                "high_risk_count": high_risk_count,
            },
        )

        logger.info(f"Broadcasted IA report generated alert for report {report_id}")

    except Exception as e:
        logger.error(f"Failed to handle ia_report_generated event: {e}", exc_info=True)


async def handle_case_status_changed_event(event: Event) -> None:
    """Handle CASE_STATUS_CHANGED event and broadcast update."""
    try:
        broadcaster = get_broadcaster()

        case_id = event.data.get("case_id")
        old_status = event.data.get("old_status")
        new_status = event.data.get("new_status")
        changed_by = event.data.get("changed_by")

        significant_changes = {
            ("new", "in_progress"),
            ("in_progress", "closed"),
            ("waiting", "in_progress"),
            ("new", "closed"),
        }

        if (old_status, new_status) in significant_changes:
            await broadcaster.broadcast(
                event_type="case_updated",
                data={
                    "alert_type": AlertType.CASE_CREATED.value,
                    "severity": AlertSeverity.INFO.value,
                    "title": "Case Status Updated",
                    "message": f"Case #{case_id} status changed: {old_status} → {new_status}",
                    "link": f"/admin/cases?case_id={case_id}",
                    "timestamp": datetime.utcnow().isoformat(),
                    "case_id": case_id,
                    "old_status": old_status,
                    "new_status": new_status,
                    "changed_by": changed_by,
                },
            )

            logger.info(f"Broadcasted case status change for case {case_id}")

    except Exception as e:
        logger.error(f"Failed to handle case_status_changed event: {e}", exc_info=True)


async def handle_high_risk_detected_event(event: Event) -> None:
    """Handle HIGH_RISK_DETECTED event and broadcast alert."""
    import app.services.event_sse_bridge as _pkg

    try:
        broadcaster = get_broadcaster()

        user_hash = event.data.get("user_hash")
        risk_factors = event.data.get("risk_factors", [])
        severity = event.data.get("severity", "high")
        if severity == "moderate":
            severity = "medium"
        if severity not in {"critical", "high", "medium", "low", "info"}:
            severity = "high"

        await broadcaster.broadcast(
            event_type="alert_created",
            data={
                "alert_type": AlertType.SYSTEM_NOTIFICATION.value,
                "severity": severity,
                "title": "High-Risk User Detected",
                "message": f"High-risk indicators detected: {', '.join(risk_factors[:3])}",
                "link": "/admin/dashboard",
                "timestamp": datetime.utcnow().isoformat(),
                "user_hash": user_hash,
                "risk_factors": risk_factors,
            },
        )

        case_id = str(event.data.get("case_id") or "").strip() or None
        assigned_to = str(event.data.get("assigned_to") or "").strip() or None
        recipient_user_ids = await _pkg._resolve_recipient_user_ids(
            assigned_to=assigned_to, case_id=case_id
        )
        case_label = f"Case #{case_id}" if case_id else "A case"
        await _pkg._create_counselor_alert(
            title="Case Needs Attention",
            message=f"{case_label} needs counselor attention based on elevated risk signals.",
            severity=AlertSeverity.HIGH,
            case_id=case_id,
            recipient_user_ids=recipient_user_ids,
            alert_type=AlertType.CASE_UPDATED,
        )

        logger.warning(f"Broadcasted high-risk detection alert for user {user_hash}")

    except Exception as e:
        logger.error(f"Failed to handle high_risk_detected event: {e}", exc_info=True)


async def handle_critical_risk_detected_event(event: Event) -> None:
    """Handle CRITICAL_RISK_DETECTED event and broadcast urgent alert."""
    import app.services.event_sse_bridge as _pkg

    try:
        broadcaster = get_broadcaster()

        user_hash = event.data.get("user_hash")
        risk_factors = event.data.get("risk_factors", [])
        case_id = event.data.get("case_id")

        await broadcaster.broadcast(
            event_type="alert_created",
            data={
                "alert_type": AlertType.SYSTEM_NOTIFICATION.value,
                "severity": AlertSeverity.CRITICAL.value,
                "title": "CRITICAL: Immediate Intervention Required",
                "message": f"Critical risk detected: {', '.join(risk_factors[:3])}",
                "link": f"/admin/cases?case_id={case_id}" if case_id else "/admin/dashboard",
                "timestamp": datetime.utcnow().isoformat(),
                "user_hash": user_hash,
                "risk_factors": risk_factors,
                "case_id": case_id,
            },
        )

        recipient_user_ids = await _pkg._resolve_recipient_user_ids(
            assigned_to=str(event.data.get("assigned_to") or "").strip() or None,
            case_id=str(case_id).strip() if case_id else None,
        )
        case_label = f"Case #{case_id}" if case_id else "A case"
        await _pkg._create_counselor_alert(
            title="Critical Case Requires Immediate Attention",
            message=f"{case_label} requires immediate counselor intervention.",
            severity=AlertSeverity.CRITICAL,
            case_id=str(case_id) if case_id else None,
            recipient_user_ids=recipient_user_ids,
            alert_type=AlertType.CASE_UPDATED,
        )

        logger.critical(f"Broadcasted critical-risk alert for user {user_hash}")

    except Exception as e:
        logger.error(f"Failed to handle critical_risk_detected event: {e}", exc_info=True)
