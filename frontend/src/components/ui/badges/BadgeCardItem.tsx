"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { FiAward, FiExternalLink, FiHelpCircle, FiLock } from "react-icons/fi";
import InteractiveBadgeCard from "@/components/ui/InteractiveBadgeCard";
import { Tooltip } from "@/components/ui/Tooltip";
import {
  DEFAULT_BADGE_PLACEHOLDER_IMAGE,
  getBadgeMeta,
  getChainShortName,
  getExplorerTxUrl,
  getIpfsUrl,
} from "@/lib/badgeConstants";
import {
  BADGE_EASE,
  cardVariants,
  FALLBACK_CHAIN_ID,
  formatAwardDate,
  type EarnedBadge,
} from "./types";

interface BadgeCardItemProps {
  badgeId: number;
  earnedBadge?: EarnedBadge;
  isNew: boolean;
  prefersReducedMotion: boolean | null;
}

export const BadgeCardItem = React.memo(function BadgeCardItem({
  badgeId,
  earnedBadge,
  isNew,
  prefersReducedMotion,
}: BadgeCardItemProps) {
  const meta = getBadgeMeta(badgeId);
  const isEarned = Boolean(earnedBadge);
  const awardedDate = formatAwardDate(earnedBadge?.awarded_at);
  const chainId = earnedBadge?.chain_id ?? FALLBACK_CHAIN_ID;
  const explorerUrl = earnedBadge?.transaction_hash
    ? getExplorerTxUrl(chainId, earnedBadge.transaction_hash)
    : undefined;
  const chainLabel = isEarned ? getChainShortName(chainId) : undefined;
  const tooltipTitle = meta.description || "";

  const badgeBody = (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-white/90">{meta.name}</span>
      </div>
      {meta.description && (
        <p className="mt-2 text-xs text-white/60 line-clamp-2">{meta.description}</p>
      )}

      <div className="mt-5 flex flex-1 items-center justify-center">
        {isEarned ? (
          <motion.div
            className="relative"
            whileHover={prefersReducedMotion ? undefined : { scale: 1.08, rotate: -3 }}
            transition={{ duration: 0.5, ease: BADGE_EASE }}
          >
            {!prefersReducedMotion && (
              <motion.div
                aria-hidden
                className="absolute inset-0 rounded-full bg-[#FFCA40]/30 blur-xl"
                animate={{ opacity: [0.25, 0.55, 0.25], scale: [1, 1.12, 1.12, 1] }}
                transition={{ duration: 3.2, ease: BADGE_EASE, repeat: Infinity }}
              />
            )}
            {isNew && !prefersReducedMotion && (
              <motion.span
                aria-hidden
                className="absolute inset-0 rounded-full ring-2 ring-[#FFCA40]"
                initial={{ scale: 0.7, opacity: 0.9 }}
                animate={{ scale: 1.7, opacity: 0 }}
                transition={{ duration: 1.1, ease: BADGE_EASE, repeat: 2, repeatDelay: 0.35 }}
              />
            )}
            <Image
              src={getIpfsUrl(meta.image)}
              alt={meta.name}
              width={88}
              height={88}
              className="relative h-20 w-20 rounded-full border border-[#FFCA40]/40 bg-black/30 object-cover shadow-[0_0_24px_rgba(255,202,64,0.35)]"
              onError={(event) => {
                event.currentTarget.src = DEFAULT_BADGE_PLACEHOLDER_IMAGE;
              }}
            />
          </motion.div>
        ) : (
          <motion.span
            className="flex h-20 w-20 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/40"
            whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
            transition={{ duration: 0.5, ease: BADGE_EASE }}
          >
            <FiHelpCircle className="h-8 w-8" />
          </motion.span>
        )}
      </div>

      <div className="mt-5 flex flex-col items-center gap-2 text-xs text-white/60">
        {isEarned ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FFCA40]/40 bg-[#FFCA40]/10 px-3 py-1 text-[#FFCA40]">
            <FiAward className="h-3.5 w-3.5" />
            <span>{awardedDate ?? "Recently earned"}</span>
            {chainLabel && (
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white/70">
                {chainLabel}
              </span>
            )}
            {explorerUrl && <FiExternalLink className="h-3.5 w-3.5" />}
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1">
            <FiLock className="h-3.5 w-3.5" />
            <span>Keep exploring AICare to unlock</span>
          </div>
        )}
      </div>
    </div>
  );

  const cardClassName = `relative flex h-full flex-col rounded-2xl border p-6 transition duration-200 ${
    isEarned
      ? "border-[#FFCA40]/50 bg-linear-to-br from-[#FFCA40]/15 via-white/10 to-white/5 hover:border-[#FFCA40]/80 hover:shadow-[0_0_25px_rgba(255,202,64,0.35)]"
      : "border-white/10 bg-white/5 opacity-80"
  }`;

  const cardProps = {
    className: cardClassName,
    href: isEarned ? explorerUrl : undefined,
    isEarned,
    ariaLabel: isEarned ? `View blockchain details for ${meta.name}` : `${meta.name} is locked`,
  };

  return tooltipTitle ? (
    <motion.div variants={prefersReducedMotion ? undefined : cardVariants}>
      <Tooltip title={tooltipTitle} placement="top">
        <InteractiveBadgeCard {...cardProps}>{badgeBody}</InteractiveBadgeCard>
      </Tooltip>
    </motion.div>
  ) : (
    <motion.div variants={prefersReducedMotion ? undefined : cardVariants}>
      <InteractiveBadgeCard {...cardProps}>{badgeBody}</InteractiveBadgeCard>
    </motion.div>
  );
});
