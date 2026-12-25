"""Admin badge management routes (multi-chain)."""
from __future__ import annotations

from fastapi import APIRouter

from .helpers import (
    _as_issuance_response,
    _as_template_response,
    _explorer_tx_url,
    _get_chain_display,
)
from .onchain import (
    list_badge_issuances,
    mint_badge_to_user,
    publish_badge_template,
    router as onchain_router,
)
from .templates import (
    create_badge_template,
    list_badge_templates,
    list_supported_chains,
    router as templates_router,
    update_badge_template,
    upload_badge_image,
)

router = APIRouter(prefix="/badges", tags=["Admin Badges"])
router.include_router(templates_router)
router.include_router(onchain_router)

__all__ = [
    "router",
    "_get_chain_display",
    "_explorer_tx_url",
    "_as_template_response",
    "_as_issuance_response",
    "list_supported_chains",
    "list_badge_templates",
    "create_badge_template",
    "update_badge_template",
    "upload_badge_image",
    "publish_badge_template",
    "mint_badge_to_user",
    "list_badge_issuances",
]
