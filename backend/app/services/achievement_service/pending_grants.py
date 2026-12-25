"""Retroactive badge minting for pending wallet-less grants."""
from __future__ import annotations

import logging
from datetime import datetime
from typing import List, Set

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.blockchain.nft.chain_registry import get_chain_config
from app.domains.blockchain.nft.nft_client_factory import NFTClientFactory
from app.models import PendingBadgeGrant, User, UserBadge
from app.schemas.user import EarnedBadgeInfo

from .rules import DUAL_MINT_CHAIN_IDS

logger = logging.getLogger(__name__)


async def drain_pending_grants(db: AsyncSession, user: User) -> List[EarnedBadgeInfo]:
    """Retroactively mint all pending badge grants for a user who just linked their wallet."""
    if not user.wallet_address:
        return []

    grants_result = await db.execute(
        select(PendingBadgeGrant).where(PendingBadgeGrant.user_id == user.id)
    )
    grants = grants_result.scalars().all()
    if not grants:
        return []

    factory = NFTClientFactory()
    awarded_badges_res = await db.execute(
        select(UserBadge.badge_id, UserBadge.chain_id).filter(UserBadge.user_id == user.id)
    )
    awarded_badges: Set[tuple[int, int]] = {
        (int(r[0]), int(r[1])) for r in awarded_badges_res.all()
    }

    minted: List[EarnedBadgeInfo] = []
    now = datetime.now()

    for grant in grants:
        succeeded_on_any_chain = False
        for chain_id in DUAL_MINT_CHAIN_IDS:
            cfg = get_chain_config(chain_id)
            if not cfg or not cfg.contract_address:
                continue

            badge_key = (grant.badge_id, chain_id)
            if badge_key in awarded_badges:
                succeeded_on_any_chain = True
                continue

            try:
                tx_hash = await factory.mint_badge(chain_id, user.wallet_address, grant.badge_id)
                if tx_hash:
                    awarded_badges.add(badge_key)
                    db.add(
                        UserBadge(
                            user_id=user.id,
                            badge_id=grant.badge_id,
                            chain_id=chain_id,
                            contract_address=cfg.contract_address,
                            transaction_hash=tx_hash,
                            awarded_at=now,
                        )
                    )
                    minted.append(
                        EarnedBadgeInfo(
                            badge_id=grant.badge_id,
                            awarded_at=now,
                            transaction_hash=tx_hash,
                            contract_address=cfg.contract_address,
                        )
                    )
                    succeeded_on_any_chain = True
                    logger.info(
                        "Drained pending grant: badge %s minted on chain %s for user %s",
                        grant.badge_id,
                        chain_id,
                        user.id,
                    )
            except Exception as exc:
                logger.warning(
                    "Failed to drain pending grant badge %s on chain %s for user %s: %s",
                    grant.badge_id,
                    chain_id,
                    user.id,
                    exc,
                )

        if succeeded_on_any_chain:
            await db.delete(grant)

    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        logger.warning(
            "Integrity error during pending grant drain for user %s — badges may already exist.",
            user.id,
        )
    except Exception:
        await db.rollback()
        raise

    logger.info("Drained %s pending badge grants for user %s", len(minted), user.id)
    return minted
