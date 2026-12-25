"""Badge evaluation, minting, persistence, and pending grant draining."""
from __future__ import annotations

import logging
from datetime import datetime
from typing import Any, Dict, List, Set

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.blockchain.nft.chain_registry import get_chain_config
from app.domains.blockchain.nft.nft_client_factory import NFTClientFactory
from app.models import BadgeTemplate, PendingBadgeGrant, User, UserBadge
from app.schemas.user import EarnedBadgeInfo

from .metrics import _load_achievement_metrics
from .rules import (
    DUAL_MINT_CHAIN_IDS,
    AchievementAction,
    AchievementMetrics,
    _criteria_qualifies,
    _qualifies,
    _rules_for_action,
)

logger = logging.getLogger(__name__)


async def _attempt_dual_chain_mint(
    *,
    factory: NFTClientFactory,
    user: User,
    action: AchievementAction,
    badge_id: int,
    reason: str,
    awarded_badges: Set[tuple[int, int]],
    badges_to_add_to_db: List[Dict[str, Any]],
    pending_grants_to_add: List[Dict[str, Any]],
) -> None:
    """Mint badge on all chains in DUAL_MINT_CHAIN_IDS or record a pending grant."""
    if not user.wallet_address:
        logger.info(
            "User %s qualifies for badge %s (%s) but has no linked wallet — recording pending grant",
            user.id,
            badge_id,
            reason,
        )
        # Store eligibility so the badge can be minted retroactively once
        # the user links their wallet via /api/v1/link-did.
        pending_grants_to_add.append({"badge_id": badge_id, "reason": reason, "action": action})
        return

    logger.info(
        "User %s qualifies for badge %s (%s) - attempting mint on %s chains",
        user.id,
        badge_id,
        reason,
        len(DUAL_MINT_CHAIN_IDS),
    )

    for chain_id in DUAL_MINT_CHAIN_IDS:
        cfg = get_chain_config(chain_id)
        if not cfg or not cfg.contract_address:
            logger.warning("Chain %s not configured for badge minting, skipping", chain_id)
            continue

        badge_key = (badge_id, chain_id)
        if badge_key in awarded_badges:
            logger.debug("User already has badge %s on chain %s, skipping", badge_id, chain_id)
            continue

        try:
            tx_hash = await factory.mint_badge(chain_id, user.wallet_address, badge_id)
            if tx_hash:
                awarded_badges.add(badge_key)
                badges_to_add_to_db.append(
                    {
                        "badge_id": badge_id,
                        "chain_id": chain_id,
                        "contract_address": cfg.contract_address,
                        "tx_hash": tx_hash,
                    }
                )
                logger.info(
                    "Badge %s minted successfully on chain %s for user %s (tx: %s)",
                    badge_id,
                    chain_id,
                    user.id,
                    tx_hash[:16] + "...",
                )
            else:
                logger.warning(
                    "Badge %s mint returned no tx_hash on chain %s for user %s",
                    badge_id,
                    chain_id,
                    user.id,
                )
        except Exception as exc:
            logger.warning(
                "Failed to mint badge %s on chain %s for user %s: %s. Continuing with other chains.",
                badge_id,
                chain_id,
                user.id,
                exc,
            )


async def _mint_admin_templates(
    *,
    factory: NFTClientFactory,
    user: User,
    admin_templates: List[BadgeTemplate],
    metrics: AchievementMetrics,
    awarded_badges: Set[tuple[int, int]],
    badges_to_add_to_db: List[Dict[str, Any]],
) -> None:
    """Evaluate and mint published auto-award admin badge templates."""
    for template in admin_templates:
        criteria = template.auto_award_criteria or {}
        if not isinstance(criteria, dict):
            logger.warning(
                "Skipping auto-award template %s: criteria must be a JSON object.",
                template.id,
            )
            continue
        if not _criteria_qualifies(criteria, metrics):
            continue

        # Admin templates mint on their specified chain only (not dual-chain)
        template_chain_id = int(template.chain_id)
        template_cfg = get_chain_config(template_chain_id)
        if not template_cfg or not template_cfg.contract_address:
            logger.warning(
                "Admin template %s chain %s not configured, skipping",
                template.id,
                template_chain_id,
            )
            continue

        badge_key = (int(template.token_id), template_chain_id)
        if badge_key in awarded_badges or not user.wallet_address:
            continue

        try:
            tx_hash = await factory.mint_badge(
                template_chain_id, user.wallet_address, int(template.token_id)
            )
            if tx_hash:
                awarded_badges.add(badge_key)
                badges_to_add_to_db.append(
                    {
                        "badge_id": int(template.token_id),
                        "chain_id": template_chain_id,
                        "contract_address": template_cfg.contract_address,
                        "tx_hash": tx_hash,
                    }
                )
                logger.info(
                    "Admin template %s badge minted on chain %s for user %s",
                    template.id,
                    template_chain_id,
                    user.id,
                )
        except Exception as exc:
            logger.warning(
                "Failed to mint admin template %s badge on chain %s: %s",
                template.id,
                template_chain_id,
                exc,
            )


async def trigger_achievement_check(
    db: AsyncSession,
    user: User,
    *,
    action: AchievementAction,
    fail_on_config_error: bool = False,
) -> List[EarnedBadgeInfo]:
    """Evaluate and mint badges relevant to a specific user action."""
    candidate_rules = _rules_for_action(action)
    metrics = await _load_achievement_metrics(db, user)

    configured_dual_chains = [
        chain_id
        for chain_id in DUAL_MINT_CHAIN_IDS
        if (cfg := get_chain_config(chain_id)) and cfg.contract_address
    ]
    if not configured_dual_chains and fail_on_config_error and candidate_rules:
        raise RuntimeError(
            f"No NFT contract addresses configured for DUAL_MINT_CHAIN_IDS: {DUAL_MINT_CHAIN_IDS}"
        )
    if not configured_dual_chains and candidate_rules:
        logger.warning(
            "No NFT contract addresses configured for DUAL_MINT_CHAIN_IDS %s. Skipping default rules for user %s action=%s",
            DUAL_MINT_CHAIN_IDS,
            user.id,
            action,
        )

    awarded_badges_res = await db.execute(
        select(UserBadge.badge_id, UserBadge.chain_id).filter(UserBadge.user_id == user.id)
    )
    awarded_badges: Set[tuple[int, int]] = {
        (int(row[0]), int(row[1])) for row in awarded_badges_res.all()
    }

    template_stmt = (
        select(BadgeTemplate)
        .where(
            BadgeTemplate.auto_award_enabled.is_(True),
            BadgeTemplate.status == "PUBLISHED",
            BadgeTemplate.auto_award_action == action,
        )
        .order_by(BadgeTemplate.created_at.asc())
    )
    admin_templates = list((await db.execute(template_stmt)).scalars().all())

    if not candidate_rules and not admin_templates:
        return []

    factory = NFTClientFactory()
    badges_to_add_to_db: List[Dict[str, Any]] = []
    pending_grants_to_add: List[Dict[str, Any]] = []

    if configured_dual_chains:
        for rule in candidate_rules:
            if _qualifies(rule, metrics):
                await _attempt_dual_chain_mint(
                    factory=factory,
                    user=user,
                    action=action,
                    badge_id=rule.badge_id,
                    reason=rule.reason,
                    awarded_badges=awarded_badges,
                    badges_to_add_to_db=badges_to_add_to_db,
                    pending_grants_to_add=pending_grants_to_add,
                )

    await _mint_admin_templates(
        factory=factory,
        user=user,
        admin_templates=admin_templates,
        metrics=metrics,
        awarded_badges=awarded_badges,
        badges_to_add_to_db=badges_to_add_to_db,
    )

    if not badges_to_add_to_db and not pending_grants_to_add:
        return []

    current_time = datetime.now()
    newly_awarded_badges: List[EarnedBadgeInfo] = []
    for badge_info in badges_to_add_to_db:
        db.add(
            UserBadge(
                user_id=user.id,
                badge_id=badge_info["badge_id"],
                contract_address=badge_info["contract_address"],
                transaction_hash=badge_info["tx_hash"],
                chain_id=badge_info["chain_id"],
                awarded_at=current_time,
            )
        )
        newly_awarded_badges.append(
            EarnedBadgeInfo(
                badge_id=badge_info["badge_id"],
                awarded_at=current_time,
                transaction_hash=badge_info["tx_hash"],
                contract_address=badge_info["contract_address"],
            )
        )

    # Persist pending grants so they survive until the user links a wallet.
    for grant_info in pending_grants_to_add:
        db.add(
            PendingBadgeGrant(
                user_id=user.id,
                badge_id=grant_info["badge_id"],
                reason=grant_info["reason"],
                action_context=grant_info.get("action"),
                qualified_at=current_time,
            )
        )

    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        logger.info(
            "Concurrent badge insert detected for user %s; awards likely already persisted.",
            user.id,
        )
        return []
    except Exception:
        await db.rollback()
        raise

    logger.info(
        "Saved %s new badge awards for user %s (action=%s)",
        len(newly_awarded_badges),
        user.id,
        action,
    )
    return newly_awarded_badges


async def sync_user_achievements(
    db: AsyncSession,
    user: User,
    *,
    fail_on_config_error: bool = True,
) -> List[EarnedBadgeInfo]:
    """Manual sync path that evaluates all rule groups."""
    return await trigger_achievement_check(
        db,
        user,
        action="manual_sync",
        fail_on_config_error=fail_on_config_error,
    )
