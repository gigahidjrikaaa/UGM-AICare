"""Configuration, error-classification, and pure value helpers for autopilot worker."""

from __future__ import annotations

import hashlib
import os
import socket
from datetime import datetime

from sqlalchemy.exc import DBAPIError, OperationalError

from app.domains.mental_health.models.autopilot_actions import AutopilotAction
from app.domains.mental_health.models.cases import CaseSeverityEnum


def _is_db_connectivity_error(exc: Exception) -> bool:
    if isinstance(
        exc,
        (socket.gaierror, ConnectionError, TimeoutError, OperationalError, DBAPIError, OSError),
    ):
        return True
    message = str(exc).lower()
    connectivity_markers = (
        "getaddrinfo failed",
        "name or service not known",
        "temporary failure in name resolution",
        "could not translate host name",
        "connection refused",
        "connection timed out",
        "server closed the connection",
    )
    return any(marker in message for marker in connectivity_markers)


def _parse_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "t", "yes", "y", "on"}


def _parse_int_env(name: str, default: int, minimum: int = 1) -> int:
    raw = os.getenv(name)
    if raw is None:
        return default
    try:
        parsed = int(raw)
    except ValueError:
        return default
    return max(minimum, parsed)


def _get_retry_config() -> tuple[int, int]:
    max_retries = _parse_int_env("AUTOPILOT_MAX_RETRIES", default=5, minimum=1)
    base_seconds = _parse_int_env("AUTOPILOT_RETRY_BASE_SECONDS", default=30, minimum=1)
    return max_retries, base_seconds


def _is_onchain_placeholder_enabled() -> bool:
    return _parse_bool(os.getenv("AUTOPILOT_ONCHAIN_PLACEHOLDER"), default=True)


def _risk_to_case_severity(risk_level: str) -> CaseSeverityEnum:
    normalized = (risk_level or "none").strip().lower()
    if normalized in {"critical"}:
        return CaseSeverityEnum.critical
    if normalized in {"high"}:
        return CaseSeverityEnum.high
    if normalized in {"moderate", "med", "medium"}:
        return CaseSeverityEnum.med
    return CaseSeverityEnum.low


def _simulated_tx_hash(action: AutopilotAction) -> str:
    raw = f"autopilot:{action.id}:{action.idempotency_key}:{datetime.utcnow().isoformat()}"
    return f"0x{hashlib.sha256(raw.encode('utf-8')).hexdigest()}"


def _normalize_bytes32_hex(value: str, field_name: str) -> str:
    normalized = value.strip().lower()
    if not normalized.startswith("0x"):
        normalized = f"0x{normalized}"
    if len(normalized) != 66:
        raise ValueError(f"{field_name} must be 32-byte hex")
    int(normalized[2:], 16)
    return normalized


def _derive_attestation_id(action: AutopilotAction) -> str:
    payload = action.payload_json or {}
    explicit_id = payload.get("attestation_id")
    if isinstance(explicit_id, str) and explicit_id.strip():
        return _normalize_bytes32_hex(explicit_id, "attestation_id")

    attestation_record_id = payload.get("attestation_record_id")
    if isinstance(attestation_record_id, int):
        derived = hashlib.sha256(
            f"attestation-record:{attestation_record_id}".encode("utf-8")
        ).hexdigest()
        return f"0x{derived}"

    fallback = hashlib.sha256(
        f"autopilot-action:{action.id}:{action.idempotency_key}".encode("utf-8")
    ).hexdigest()
    return f"0x{fallback}"
