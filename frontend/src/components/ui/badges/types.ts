import type { Variants } from "framer-motion";

// HACKATHON: Fallback chain changed to BSC Testnet for BNB Chain hackathon.
export const FALLBACK_CHAIN_ID = 97;

/** Signature easing — heavy mass, fluid settle (matches the console system). */
export const BADGE_EASE = [0.32, 0.72, 0, 1] as const;

export const gridVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

export const cardVariants: Variants = {
  hidden: { opacity: 0, y: 28, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.75, ease: BADGE_EASE },
  },
};

export interface EarnedBadge {
  badge_id: number;
  awarded_at: string;
  transaction_hash: string;
  contract_address: string;
  chain_id?: number;
}

export interface EarnedBadgeInfo {
  badge_id: number;
  awarded_at: string;
  transaction_hash: string;
  contract_address: string;
  chain_id?: number;
}

export interface SyncAchievementsResponse {
  message: string;
  newly_awarded_badges: EarnedBadgeInfo[];
}

export function formatAwardDate(iso: string | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatRelativeTimestamp(date: Date | null): string {
  if (!date) return "not synced yet";

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60_000) return "just now";

  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 60) {
    return `${diffMinutes} minute${diffMinutes === 1 ? "" : "s"} ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) {
    return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
  }

  return date.toLocaleDateString();
}
