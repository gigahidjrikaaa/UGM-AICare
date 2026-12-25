"""Chain discovery, badge template CRUD, and image upload routes."""
from __future__ import annotations

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.blockchain.nft.chain_registry import (
    DEFAULT_BADGE_CHAIN_ID,
    SUPPORTED_CHAINS,
    get_chain_config,
)
from app.domains.blockchain.nft.nft_client_factory import NFTClientFactory
from app.domains.blockchain.pinata_client import PinataError, pin_file_to_ipfs
from app.models import BadgeTemplate, User
from app.schemas.admin.badges import (
    BadgeTemplateCreate,
    BadgeTemplateListResponse,
    BadgeTemplateResponse,
    BadgeTemplateUpdate,
    ChainInfoResponse,
    ChainsListResponse,
)

from .helpers import _as_template_response

router = APIRouter()


@router.get("/chains", response_model=ChainsListResponse)
async def list_supported_chains(
    admin_user: User = Depends(get_admin_user),
) -> ChainsListResponse:
    """Return every registered chain with its readiness status."""
    del admin_user
    factory = NFTClientFactory()
    ready_ids = set(factory.list_ready_chains())

    chains = [
        ChainInfoResponse(
            chain_id=cfg.chain_id,
            name=cfg.name,
            short_name=cfg.short_name,
            explorer_base_url=cfg.explorer_base_url,
            native_currency=cfg.native_currency,
            is_testnet=cfg.is_testnet,
            is_ready=cfg.chain_id in ready_ids,
        )
        for cfg in SUPPORTED_CHAINS.values()
    ]
    return ChainsListResponse(chains=chains)


@router.get("/templates", response_model=BadgeTemplateListResponse)
async def list_badge_templates(
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> BadgeTemplateListResponse:
    """List all badge templates, newest first."""
    del admin_user
    result = await db.execute(
        select(BadgeTemplate).order_by(BadgeTemplate.created_at.desc())
    )
    templates = list(result.scalars())
    return BadgeTemplateListResponse(
        templates=[_as_template_response(t) for t in templates],
    )


@router.post(
    "/templates",
    response_model=BadgeTemplateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_badge_template(
    payload: BadgeTemplateCreate,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> BadgeTemplateResponse:
    """Create a new DRAFT badge template on the chosen chain."""
    del admin_user

    chain_id = payload.chain_id or DEFAULT_BADGE_CHAIN_ID
    cfg = get_chain_config(chain_id)
    if cfg is None:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported chain_id={chain_id}",
        )

    contract_address = (cfg.contract_address or "").strip()
    if not contract_address:
        raise HTTPException(
            status_code=500,
            detail=f"NFT contract address not configured for {cfg.name}",
        )

    if payload.auto_award_enabled:
        if not payload.auto_award_action:
            raise HTTPException(
                status_code=400,
                detail="auto_award_action is required when auto_award_enabled=true",
            )
        if not payload.auto_award_criteria:
            raise HTTPException(
                status_code=400,
                detail="auto_award_criteria is required when auto_award_enabled=true",
            )

    template = BadgeTemplate(
        chain_id=chain_id,
        contract_address=contract_address,
        token_id=payload.token_id,
        name=payload.name,
        description=payload.description,
        auto_award_enabled=payload.auto_award_enabled,
        auto_award_action=payload.auto_award_action,
        auto_award_criteria=payload.auto_award_criteria,
        status="DRAFT",
    )
    db.add(template)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Token ID {payload.token_id} already exists on chain {chain_id}",
        )
    await db.refresh(template)
    return _as_template_response(template)


@router.patch("/templates/{template_id}", response_model=BadgeTemplateResponse)
async def update_badge_template(
    template_id: int,
    payload: BadgeTemplateUpdate,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> BadgeTemplateResponse:
    """Update name/description of a DRAFT template."""
    del admin_user

    template = await db.get(BadgeTemplate, template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Badge template not found")
    if template.status != "DRAFT":
        raise HTTPException(
            status_code=409,
            detail="Published badges are immutable; create a new token id",
        )

    if payload.name is not None:
        template.name = payload.name
    if payload.description is not None:
        template.description = payload.description

    provided = payload.model_fields_set
    if "auto_award_enabled" in provided:
        template.auto_award_enabled = bool(payload.auto_award_enabled)
    if "auto_award_action" in provided:
        template.auto_award_action = payload.auto_award_action
    if "auto_award_criteria" in provided:
        template.auto_award_criteria = payload.auto_award_criteria

    if template.auto_award_enabled:
        if not template.auto_award_action:
            raise HTTPException(
                status_code=400,
                detail="auto_award_action is required when auto_award_enabled=true",
            )
        if not template.auto_award_criteria:
            raise HTTPException(
                status_code=400,
                detail="auto_award_criteria is required when auto_award_enabled=true",
            )

    db.add(template)
    await db.commit()
    await db.refresh(template)
    return _as_template_response(template)


@router.post("/templates/{template_id}/image", response_model=BadgeTemplateResponse)
async def upload_badge_image(
    template_id: int,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> BadgeTemplateResponse:
    """Upload or replace the badge image (IPFS via Pinata). Only allowed on DRAFT."""
    del admin_user

    template = await db.get(BadgeTemplate, template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Badge template not found")
    if template.status != "DRAFT":
        raise HTTPException(status_code=409, detail="Cannot change image after publish")

    content_type = (file.content_type or "").lower()
    if not content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image uploads are supported")

    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Empty file")
    if len(raw) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image too large (max 5 MB)")

    try:
        pin = await pin_file_to_ipfs(
            file_bytes=raw,
            filename=file.filename or f"badge-{template.token_id}.png",
            content_type=content_type,
            name=f"badge-{template.token_id}-{template.name}",
        )
    except PinataError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    template.image_cid = pin.cid
    template.image_mime = content_type
    template.image_filename = file.filename
    db.add(template)
    await db.commit()
    await db.refresh(template)
    return _as_template_response(template)
