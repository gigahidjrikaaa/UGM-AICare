"""On-chain badge minting and attestation publishing autopilot handlers."""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any

from sqlalchemy import select

from app.domains.blockchain.attestation import (
    AttestationClientFactory,
    DEFAULT_ATTESTATION_CHAIN_ID,
)
from app.domains.blockchain.nft.chain_registry import DEFAULT_BADGE_CHAIN_ID
from app.domains.blockchain.nft.nft_client_factory import NFTClientFactory
from app.domains.mental_health.models.autopilot_actions import AutopilotAction
from app.domains.mental_health.models.quests import AttestationRecord, AttestationStatusEnum
from app.models import User

from .config import (
    _derive_attestation_id,
    _normalize_bytes32_hex,
    _simulated_tx_hash,
)

logger = logging.getLogger(__name__)


async def _resolve_wallet_from_payload(payload: dict[str, Any]) -> str | None:
    import app.domains.mental_health.services.autopilot_worker as _pkg

    wallet = payload.get("recipient_wallet") or payload.get("wallet_address")
    if isinstance(wallet, str) and wallet.strip():
        return wallet.strip()

    user_id = payload.get("user_id")
    if isinstance(user_id, int):
        async with _pkg.AsyncSessionLocal() as db:
            user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
            if user and isinstance(user.wallet_address, str) and user.wallet_address.strip():
                return user.wallet_address.strip()
    return None


async def _handle_onchain_placeholder(action: AutopilotAction) -> dict[str, Any]:
    payload = action.payload_json or {}
    chain_id = int(payload.get("chain_id") or DEFAULT_BADGE_CHAIN_ID)
    tx_hash = _simulated_tx_hash(action)
    logger.warning(
        "Autopilot placeholder tx hash generated for action_id=%s action_type=%s chain_id=%s. "
        "No real blockchain transaction was submitted.",
        action.id,
        action.action_type.value,
        chain_id,
    )
    return {"chain_id": chain_id, "tx_hash": tx_hash}


async def _handle_mint_badge(action: AutopilotAction) -> dict[str, Any]:
    payload = action.payload_json or {}
    chain_id = int(payload.get("chain_id") or DEFAULT_BADGE_CHAIN_ID)
    badge_id_raw = payload.get("badge_id", payload.get("token_id"))
    if badge_id_raw is None:
        raise ValueError("mint_badge requires badge_id or token_id")

    badge_id = int(badge_id_raw)
    amount = int(payload.get("amount") or 1)
    recipient_wallet = await _resolve_wallet_from_payload(payload)
    if not recipient_wallet:
        raise ValueError(
            "mint_badge requires recipient_wallet/wallet_address or a user with linked wallet"
        )

    tx_hash = await NFTClientFactory.mint_badge(chain_id, recipient_wallet, badge_id, amount)
    if not tx_hash:
        raise RuntimeError("Failed to submit mint_badge transaction")

    return {"chain_id": chain_id, "tx_hash": tx_hash, "badge_id": badge_id, "amount": amount}


async def _handle_publish_attestation(action: AutopilotAction) -> dict[str, Any]:
    import app.domains.mental_health.services.autopilot_worker as _pkg

    payload = action.payload_json or {}
    chain_id = int(payload.get("chain_id") or DEFAULT_ATTESTATION_CHAIN_ID)
    attestation_id = _derive_attestation_id(action)
    attestation_record_id = payload.get("attestation_record_id")

    payload_hash_value = payload.get("payload_hash")
    if isinstance(payload_hash_value, str) and payload_hash_value.strip():
        payload_hash = _normalize_bytes32_hex(payload_hash_value, "payload_hash")
    else:
        payload_hash = f"0x{action.payload_hash}"

    schema = str(payload.get("schema") or "aicare.autopilot.attestation.v1")
    metadata_uri = str(payload.get("metadata_uri") or "")
    subject = payload.get("subject_wallet") or payload.get("wallet_address")
    subject_wallet = str(subject).strip() if isinstance(subject, str) and subject.strip() else None

    logger.info(
        "Autopilot attestation publish start action_id=%s chain_id=%s attestation_record_id=%s attestation_id=%s",
        action.id,
        chain_id,
        attestation_record_id,
        attestation_id,
    )

    tx_hash = await AttestationClientFactory.publish_attestation(
        chain_id=chain_id,
        attestation_id=attestation_id,
        payload_hash=payload_hash,
        action_id=int(action.id),
        subject=subject_wallet,
        schema=schema,
        metadata_uri=metadata_uri,
    )
    if not tx_hash:
        raise RuntimeError("Failed to submit publish_attestation transaction")

    if isinstance(attestation_record_id, int):
        async with _pkg.AsyncSessionLocal() as db:
            record = (
                await db.execute(
                    select(AttestationRecord).where(AttestationRecord.id == attestation_record_id)
                )
            ).scalar_one_or_none()
            if record is not None:
                record.status = AttestationStatusEnum.CONFIRMED
                record.processed_at = datetime.utcnow()
                extra = dict(record.extra_data or {})
                extra["tx_hash"] = tx_hash
                extra["chain_id"] = chain_id
                extra["attestation_id"] = attestation_id
                record.extra_data = extra
                await db.commit()

    logger.info(
        "Autopilot attestation publish submitted action_id=%s chain_id=%s tx_hash=%s attestation_id=%s",
        action.id,
        chain_id,
        tx_hash,
        attestation_id,
    )

    return {
        "chain_id": chain_id,
        "tx_hash": tx_hash,
        "attestation_id": attestation_id,
        "schema": schema,
    }
