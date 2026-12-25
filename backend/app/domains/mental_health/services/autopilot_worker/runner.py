"""Autopilot action dispatcher, queue processor, and worker loop."""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_database_endpoint_summary
from app.domains.mental_health.models.autopilot_actions import (
    AutopilotAction,
    AutopilotActionStatus,
    AutopilotActionType,
)
from app.domains.mental_health.services.autopilot_action_service import (
    list_due_actions,
    mark_confirmed,
    mark_dead_letter,
    mark_failed,
    mark_running,
    schedule_retry,
)
from app.services.compliance_service import record_audit_event

from .blockchain_handlers import (
    _handle_mint_badge,
    _handle_onchain_placeholder,
    _handle_publish_attestation,
)
from .clinical_handlers import (
    _handle_content_embedding,
    _handle_create_case,
    _handle_create_checkin,
    _handle_plan_followup,
    _handle_screening_followup,
    _handle_sta_conversation_analysis,
)
from .config import (
    _get_retry_config,
    _is_db_connectivity_error,
    _is_onchain_placeholder_enabled,
    _parse_int_env,
)

logger = logging.getLogger(__name__)


def _count_dead_letter(action: AutopilotAction) -> None:
    try:
        from app.core.metrics import autopilot_dead_letter_total

        autopilot_dead_letter_total.labels(action_type=action.action_type.value).inc()
    except Exception:
        pass


async def _alert_dead_letter(db: AsyncSession, action: AutopilotAction, error_message: str) -> None:
    """Counter + admin-dashboard alert: a poisoned queue was invisible before."""
    _count_dead_letter(action)
    try:
        from app.models.alerts import AlertSeverity, AlertType
        from app.services.alert_service import get_alert_service

        await get_alert_service(db).create_alert(
            alert_type=AlertType.SYSTEM_NOTIFICATION,
            severity=AlertSeverity.HIGH,
            title="Autopilot action dead-lettered",
            message=(
                f"{action.action_type.value} action #{action.id} failed "
                f"{int(action.retry_count or 0)} retries and was dead-lettered: "
                f"{error_message[:200]}"
            ),
            alert_metadata={
                "action_id": str(action.id),
                "action_type": action.action_type.value,
                "risk_level": action.risk_level,
            },
        )
    except Exception:
        logger.warning("Dead-letter alert creation failed (non-blocking)", exc_info=True)


async def execute_autopilot_action(action: AutopilotAction) -> dict[str, Any]:
    if action.action_type == AutopilotActionType.create_case:
        return await _handle_create_case(action)
    if action.action_type == AutopilotActionType.create_checkin:
        return await _handle_create_checkin(action)
    if action.action_type == AutopilotActionType.mint_badge:
        if _is_onchain_placeholder_enabled():
            return await _handle_onchain_placeholder(action)
        return await _handle_mint_badge(action)
    if action.action_type == AutopilotActionType.publish_attestation:
        if _is_onchain_placeholder_enabled():
            return await _handle_onchain_placeholder(action)
        return await _handle_publish_attestation(action)
    if action.action_type == AutopilotActionType.sta_conversation_analysis:
        return await _handle_sta_conversation_analysis(action)
    if action.action_type == AutopilotActionType.plan_followup:
        return await _handle_plan_followup(action)
    if action.action_type == AutopilotActionType.screening_followup:
        return await _handle_screening_followup(action)
    if action.action_type == AutopilotActionType.content_embedding:
        return await _handle_content_embedding(action)
    raise ValueError(f"Unsupported action type: {action.action_type.value}")


async def process_autopilot_queue_once(batch_limit: int = 20) -> int:
    import app.domains.mental_health.services.autopilot_worker as _pkg

    max_retries, base_seconds = _get_retry_config()
    processed = 0

    async with _pkg.AsyncSessionLocal() as db:
        actions = await list_due_actions(db, limit=batch_limit, for_update=True)

        for action in actions:
            logger.info(
                "Autopilot worker processing action_id=%s action_type=%s status=%s retry_count=%s",
                action.id,
                action.action_type.value,
                action.status.value,
                int(action.retry_count or 0),
            )
            if (
                action.status == AutopilotActionStatus.failed
                and int(action.retry_count or 0) >= max_retries
            ):
                await mark_dead_letter(
                    db,
                    action,
                    error_message=action.error_message or "Exceeded max retries",
                    commit=False,
                )
                await record_audit_event(
                    db,
                    actor_id=None,
                    actor_role="system",
                    action="autopilot.action_dead_letter",
                    entity_type="autopilot_action",
                    entity_id=str(action.id),
                    extra_data={"retry_count": int(action.retry_count or 0)},
                )
                await _alert_dead_letter(db, action, action.error_message or "Exceeded max retries")
                processed += 1
                continue

            await mark_running(db, action, commit=False)
            try:
                result = await execute_autopilot_action(action)
                await mark_confirmed(
                    db,
                    action,
                    tx_hash=str(result.get("tx_hash")) if result.get("tx_hash") else None,
                    chain_id=int(result.get("chain_id")) if result.get("chain_id") else None,
                    commit=False,
                )
                await record_audit_event(
                    db,
                    actor_id=None,
                    actor_role="system",
                    action="autopilot.action_confirmed",
                    entity_type="autopilot_action",
                    entity_id=str(action.id),
                    extra_data=result,
                )
                logger.info(
                    "Autopilot action confirmed action_id=%s tx_hash=%s chain_id=%s",
                    action.id,
                    action.tx_hash,
                    action.chain_id,
                )
            except Exception as exc:
                logger.error(
                    "Autopilot action execution failed action_id=%s action_type=%s error=%s",
                    action.id,
                    action.action_type.value,
                    str(exc),
                )
                await mark_failed(db, action, error_message=str(exc), commit=False)
                retries = int(action.retry_count or 0)
                if retries >= max_retries:
                    await mark_dead_letter(db, action, error_message=str(exc), commit=False)
                    await record_audit_event(
                        db,
                        actor_id=None,
                        actor_role="system",
                        action="autopilot.action_dead_letter",
                        entity_type="autopilot_action",
                        entity_id=str(action.id),
                        extra_data={"error": str(exc), "retry_count": retries},
                    )
                    await _alert_dead_letter(db, action, str(exc))
                    await schedule_retry(db, action, base_seconds=base_seconds, commit=False)
                    await record_audit_event(
                        db,
                        actor_id=None,
                        actor_role="system",
                        action="autopilot.action_retry_scheduled",
                        entity_type="autopilot_action",
                        entity_id=str(action.id),
                        extra_data={
                            "error": str(exc),
                            "retry_count": retries,
                            "next_retry_at": (
                                action.next_retry_at.isoformat() if action.next_retry_at else None
                            ),
                        },
                    )
            processed += 1

        await db.commit()

    return processed


async def run_autopilot_worker_loop(stop_event, *, poll_seconds: int | None = None) -> None:
    interval = poll_seconds or _parse_int_env(
        "AUTOPILOT_WORKER_INTERVAL_SECONDS", default=5, minimum=1
    )
    max_db_backoff = _parse_int_env(
        "AUTOPILOT_DB_ERROR_MAX_BACKOFF_SECONDS", default=60, minimum=5
    )
    logger.info("Autopilot worker started (interval=%ss)", interval)

    consecutive_db_errors = 0
    last_db_error_log_at: datetime | None = None

    while not stop_event.is_set():
        wait_seconds = interval
        try:
            await process_autopilot_queue_once(batch_limit=20)
            consecutive_db_errors = 0
        except Exception as exc:
            if _is_db_connectivity_error(exc):
                consecutive_db_errors += 1
                wait_seconds = min(
                    max_db_backoff, interval * (2 ** min(consecutive_db_errors - 1, 5))
                )

                now = datetime.utcnow()
                should_log_trace = (
                    consecutive_db_errors == 1
                    or consecutive_db_errors % 5 == 0
                    or last_db_error_log_at is None
                    or (now - last_db_error_log_at).total_seconds() >= 60
                )

                if should_log_trace:
                    logger.error(
                        "Autopilot worker DB connectivity failure (attempt=%s, backoff=%ss, db=%s): %s",
                        consecutive_db_errors,
                        wait_seconds,
                        get_database_endpoint_summary(),
                        exc,
                        exc_info=True,
                    )
                    last_db_error_log_at = now
                else:
                    logger.warning(
                        "Autopilot worker DB connectivity failure (attempt=%s, backoff=%ss, db=%s): %s",
                        consecutive_db_errors,
                        wait_seconds,
                        get_database_endpoint_summary(),
                        exc,
                    )
            else:
                logger.error("Autopilot worker iteration failed: %s", exc, exc_info=True)
        try:
            await asyncio.wait_for(stop_event.wait(), timeout=wait_seconds)
        except asyncio.TimeoutError:
            pass

    logger.info("Autopilot worker stopped")
