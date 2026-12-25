"""On-chain badge publishing, minting, and issuance history routes."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.blockchain.nft.nft_client_factory import NFTClientFactory
from app.domains.blockchain.pinata_client import PinataError, ipfs_uri, pin_json_to_ipfs
from app.models import BadgeIssuance, BadgeTemplate, User, UserBadge
from app.schemas.admin.badges import (
    BadgeIssuanceListResponse,
    BadgeIssuanceResponse,
    BadgeMintRequest,
    BadgePublishResponse,
)

from .helpers import _as_issuance_response, _as_template_response

router = APIRouter()


@router.post("/templates/{template_id}/publish", response_model=BadgePublishResponse)
async def publish_badge_template(
    template_id: int,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> BadgePublishResponse:
    """Pin ERC-1155 metadata to IPFS and call setTokenUri on the template's chain."""
    del admin_user

    template = await db.get(BadgeTemplate, template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Badge template not found")
    if template.status != "DRAFT":
        raise HTTPException(
            status_code=409,
            detail="Badge template is already published/archived",
        )
    if not template.image_cid:
        raise HTTPException(status_code=400, detail="Upload an image before publishing")

    metadata = {
        "name": template.name,
        "description": template.description or "",
        "image": ipfs_uri(template.image_cid),
        "attributes": [
            {"trait_type": "token_id", "value": template.token_id},
            {"trait_type": "contract", "value": template.contract_address},
            {"trait_type": "chain_id", "value": template.chain_id},
        ],
    }

    try:
        pinned = await pin_json_to_ipfs(
            payload=metadata,
            name=f"badge-{template.token_id}-metadata",
        )
    except PinataError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    template.metadata_cid = pinned.cid
    template.metadata_uri = ipfs_uri(pinned.cid)
    template.status = "PUBLISHED"
    template.published_at = datetime.utcnow()
    db.add(template)
    await db.commit()
    await db.refresh(template)

    tx_hash: Optional[str] = None
    factory = NFTClientFactory()
    try:
        client = await factory.get_client(template.chain_id)
        if client and client.is_ready:
            tx_hash = await run_in_threadpool(
                client.set_token_uri,
                template.token_id,
                template.metadata_uri or "",
            )
    except Exception:
        tx_hash = None

    return BadgePublishResponse(
        template=_as_template_response(template),
        metadata_cid=pinned.cid,
        metadata_uri=template.metadata_uri or "",
        set_token_uri_tx_hash=tx_hash,
    )


@router.post(
    "/templates/{template_id}/mint",
    response_model=BadgeIssuanceResponse,
    status_code=status.HTTP_201_CREATED,
)
async def mint_badge_to_user(
    template_id: int,
    payload: BadgeMintRequest,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> BadgeIssuanceResponse:
    """Mint a published badge to a user's wallet on the template's chain."""
    template = await db.get(BadgeTemplate, template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Badge template not found")
    if template.status != "PUBLISHED":
        raise HTTPException(status_code=409, detail="Only published badges can be minted")

    user = await db.get(User, payload.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    wallet = (user.wallet_address or "").strip()
    if not wallet:
        raise HTTPException(status_code=400, detail="User has no linked wallet_address")

    issuance = BadgeIssuance(
        template_id=template.id,
        user_id=user.id,
        requested_by_admin_id=admin_user.id,
        wallet_address=wallet,
        amount=payload.amount,
        chain_id=template.chain_id,
        status="PENDING",
    )
    db.add(issuance)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This user already has an issuance for this badge on this chain",
        )
    await db.refresh(issuance)

    factory = NFTClientFactory()
    tx_hash: Optional[str] = None
    try:
        client = await factory.get_client(template.chain_id)
        if client and client.is_ready:
            tx_hash = await run_in_threadpool(
                client.mint_badge,
                wallet,
                template.token_id,
                payload.amount,
            )
    except Exception:
        tx_hash = None

    issuance.tx_hash = tx_hash
    issuance.status = "SENT" if tx_hash else "FAILED"
    issuance.error_reason = None if tx_hash else "Minting failed (no tx hash returned)"
    db.add(issuance)

    if tx_hash:
        try:
            awarded = UserBadge(
                user_id=user.id,
                badge_id=template.token_id,
                contract_address=template.contract_address,
                transaction_hash=tx_hash,
                chain_id=template.chain_id,
            )
            db.add(awarded)
        except Exception:
            pass

    await db.commit()
    await db.refresh(issuance)
    return _as_issuance_response(issuance)


@router.get("/templates/{template_id}/issuances", response_model=BadgeIssuanceListResponse)
async def list_badge_issuances(
    template_id: int,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> BadgeIssuanceListResponse:
    """List all mint issuances for a specific badge template."""
    del admin_user
    stmt = (
        select(BadgeIssuance)
        .where(BadgeIssuance.template_id == template_id)
        .order_by(BadgeIssuance.created_at.desc())
    )
    result = await db.execute(stmt)
    issuances = list(result.scalars())
    return BadgeIssuanceListResponse(
        issuances=[_as_issuance_response(i) for i in issuances],
    )
