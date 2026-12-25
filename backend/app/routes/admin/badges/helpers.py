"""Display and schema mapping helpers for admin badge routes."""
from __future__ import annotations

from typing import Optional

from app.domains.blockchain.nft.chain_registry import get_chain_config
from app.domains.blockchain.pinata_client import ipfs_uri
from app.models import BadgeIssuance, BadgeTemplate
from app.schemas.admin.badges import BadgeIssuanceResponse, BadgeTemplateResponse


def _get_chain_display(chain_id: int) -> dict[str, Optional[str]]:
    """Return chain display metadata (name, short_name, explorer) or blanks."""
    cfg = get_chain_config(chain_id)
    if cfg is None:
        return {"chain_name": None, "chain_short_name": None, "explorer_base_url": None}
    return {
        "chain_name": cfg.name,
        "chain_short_name": cfg.short_name,
        "explorer_base_url": cfg.explorer_base_url,
    }


def _explorer_tx_url(chain_id: int, tx_hash: Optional[str]) -> Optional[str]:
    """Build a full block-explorer TX link, or None."""
    if not tx_hash:
        return None
    cfg = get_chain_config(chain_id)
    return cfg.explorer_tx_url(tx_hash) if cfg else None


def _as_template_response(template: BadgeTemplate) -> BadgeTemplateResponse:
    """Convert a BadgeTemplate ORM instance to a response schema with chain metadata."""
    image_uri = ipfs_uri(template.image_cid) if template.image_cid else None
    chain_display = _get_chain_display(template.chain_id)
    return BadgeTemplateResponse(
        id=template.id,
        chain_id=template.chain_id,
        contract_address=template.contract_address,
        token_id=template.token_id,
        name=template.name,
        description=template.description,
        image_uri=image_uri,
        metadata_uri=template.metadata_uri,
        status=template.status,
        auto_award_enabled=bool(template.auto_award_enabled),
        auto_award_action=template.auto_award_action,
        auto_award_criteria=template.auto_award_criteria,
        created_at=template.created_at,
        updated_at=template.updated_at,
        published_at=template.published_at,
        **chain_display,
    )


def _as_issuance_response(issuance: BadgeIssuance) -> BadgeIssuanceResponse:
    """Convert a BadgeIssuance ORM instance to a response schema with explorer link."""
    return BadgeIssuanceResponse(
        id=issuance.id,
        template_id=issuance.template_id,
        user_id=issuance.user_id,
        chain_id=issuance.chain_id,
        wallet_address=issuance.wallet_address,
        amount=issuance.amount,
        tx_hash=issuance.tx_hash,
        status=issuance.status,
        error_reason=issuance.error_reason,
        created_at=issuance.created_at,
        updated_at=issuance.updated_at,
        explorer_tx_url=_explorer_tx_url(issuance.chain_id, issuance.tx_hash),
    )
