"""Autopilot background worker package."""

from __future__ import annotations

from app.database import AsyncSessionLocal

from .blockchain_handlers import (
    _handle_mint_badge,
    _handle_onchain_placeholder,
    _handle_publish_attestation,
    _resolve_wallet_from_payload,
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
    _derive_attestation_id,
    _get_retry_config,
    _is_db_connectivity_error,
    _is_onchain_placeholder_enabled,
    _normalize_bytes32_hex,
    _parse_bool,
    _parse_int_env,
    _risk_to_case_severity,
    _simulated_tx_hash,
)
from .runner import (
    _alert_dead_letter,
    _count_dead_letter,
    execute_autopilot_action,
    process_autopilot_queue_once,
    run_autopilot_worker_loop,
)

__all__ = [
    "AsyncSessionLocal",
    "_alert_dead_letter",
    "_count_dead_letter",
    "_derive_attestation_id",
    "_get_retry_config",
    "_handle_content_embedding",
    "_handle_create_case",
    "_handle_create_checkin",
    "_handle_mint_badge",
    "_handle_onchain_placeholder",
    "_handle_plan_followup",
    "_handle_publish_attestation",
    "_handle_screening_followup",
    "_handle_sta_conversation_analysis",
    "_is_db_connectivity_error",
    "_is_onchain_placeholder_enabled",
    "_normalize_bytes32_hex",
    "_parse_bool",
    "_parse_int_env",
    "_resolve_wallet_from_payload",
    "_risk_to_case_severity",
    "_simulated_tx_hash",
    "execute_autopilot_action",
    "process_autopilot_queue_once",
    "run_autopilot_worker_loop",
]
