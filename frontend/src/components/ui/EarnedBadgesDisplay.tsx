"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { motion, useReducedMotion } from "framer-motion";
import { FiAward, FiLoader, FiRefreshCw } from "react-icons/fi";

import apiClient from "@/services/api";
import { badgeMetadataMap, getBadgeMeta } from "@/lib/badgeConstants";
import { BadgeCardItem } from "./badges/BadgeCardItem";
import {
  BADGE_EASE,
  formatRelativeTimestamp,
  gridVariants,
  type EarnedBadge,
  type SyncAchievementsResponse,
} from "./badges/types";

const skeletonCards = Array.from({ length: 6 });

export default function EarnedBadgesDisplay() {
  const [earnedBadges, setEarnedBadges] = useState<Record<number, EarnedBadge>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [recentlyEarned, setRecentlyEarned] = useState<Set<number>>(new Set());

  const prefersReducedMotion = useReducedMotion();

  const badgeCatalog = useMemo(() => {
    return Object.keys(badgeMetadataMap)
      .map((key) => Number(key))
      .sort((a, b) => a - b);
  }, []);

  const earnedCount = useMemo(() => Object.keys(earnedBadges).length, [earnedBadges]);
  const totalCount = badgeCatalog.length;
  const progressPercent = totalCount ? Math.round((earnedCount / totalCount) * 100) : 0;
  const lastSyncedLabel = useMemo(() => formatRelativeTimestamp(lastSyncedAt), [lastSyncedAt]);

  const fetchBadges = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const { data } = await apiClient.get<EarnedBadge[]>("/profile/my-badges");
      const mapped = data.reduce<Record<number, EarnedBadge>>((acc, badge) => {
        acc[badge.badge_id] = badge;
        return acc;
      }, {});
      setEarnedBadges(mapped);
      setLastSyncedAt(new Date());
    } catch (err) {
      console.error("Error fetching earned badges", err);
      setError("We couldn't load your badges just now. Please try again shortly.");
      setEarnedBadges({});
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleSyncAchievements = useCallback(async () => {
    if (isSyncing) return;

    setIsSyncing(true);
    setSyncError(null);
    const toastId = toast.loading("Checking for new badges...");

    try {
      const { data } = await apiClient.post<SyncAchievementsResponse>("/profile/sync-achievements");
      toast.dismiss(toastId);

      const newlyAwarded = data.newly_awarded_badges ?? [];
      if (newlyAwarded.length) {
        toast.success(
          `Unlocked ${newlyAwarded.length} new badge${newlyAwarded.length > 1 ? "s" : ""}!`,
          { duration: 4000 }
        );

        newlyAwarded.forEach((item, index) => {
          const meta = getBadgeMeta(item.badge_id);
          setTimeout(() => {
            toast.success(`Badge unlocked: ${meta.name}`, { duration: 4500 });
          }, index * 350);
        });

        setRecentlyEarned(new Set(newlyAwarded.map((item) => item.badge_id)));
        await fetchBadges();
      } else {
        toast.success("Achievements are already up to date!");
      }
      setLastSyncedAt(new Date());
    } catch (err) {
      console.error("Error syncing achievements", err);
      toast.dismiss(toastId);
      const fallback = "We couldn't synchronise your badges. Please try again.";
      setSyncError(fallback);
      toast.error(fallback);
    } finally {
      setIsSyncing(false);
    }
  }, [fetchBadges, isSyncing]);

  useEffect(() => {
    void fetchBadges();
  }, [fetchBadges]);

  const content = useMemo(() => {
    if (isLoading) {
      return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {skeletonCards.map((_, index) => (
            <div
              key={index}
              className="flex h-full flex-col justify-between rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur animate-pulse"
            >
              <div className="flex items-center justify-center">
                <div className="h-20 w-20 rounded-full bg-white/10" />
              </div>
              <div className="mt-6 space-y-3">
                <div className="h-3 w-3/4 rounded-full bg-white/10" />
                <div className="h-3 w-1/2 rounded-full bg-white/10" />
              </div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <motion.div
        variants={prefersReducedMotion ? undefined : gridVariants}
        initial={prefersReducedMotion ? undefined : "hidden"}
        animate={prefersReducedMotion ? undefined : "show"}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {badgeCatalog.map((badgeId) => (
          <BadgeCardItem
            key={badgeId}
            badgeId={badgeId}
            earnedBadge={earnedBadges[badgeId]}
            isNew={Boolean(earnedBadges[badgeId]) && recentlyEarned.has(badgeId)}
            prefersReducedMotion={prefersReducedMotion}
          />
        ))}
      </motion.div>
    );
  }, [badgeCatalog, earnedBadges, isLoading, recentlyEarned, prefersReducedMotion]);

  return (
    <div className="w-full space-y-6 text-white">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wide text-white/50">Achievements</p>
          <h3 className="flex items-center gap-2 text-xl font-semibold">
            <FiAward className="h-5 w-5 text-[#FFCA40]" />
            {earnedCount
              ? `You have earned ${earnedCount} badge${earnedCount > 1 ? "s" : ""}`
              : "Start unlocking badges"}
          </h3>
          <p className="text-sm text-white/60">
            {totalCount} badges available across the AICare experience.
          </p>
        </div>

        <div className="flex flex-col items-stretch gap-3 text-sm text-white/70 sm:flex-row sm:items-center">
          <div className="w-full min-w-50 sm:w-60">
            <div className="flex items-center justify-between text-xs uppercase tracking-wide text-white/50">
              <span>Progress</span>
              <span>{progressPercent}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full origin-left rounded-full bg-[#FFCA40]"
                initial={prefersReducedMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: progressPercent / 100 }}
                transition={{ duration: 1.0, ease: BADGE_EASE }}
                style={{ width: "100%" }}
              />
            </div>
          </div>
          <p className="text-xs text-white/50">Last synced {lastSyncedLabel}.</p>
          <button
            type="button"
            onClick={handleSyncAchievements}
            disabled={isSyncing}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:border-[#FFCA40] hover:text-[#FFCA40] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSyncing ? (
              <>
                <FiLoader className="h-4 w-4 animate-spin" />
                Syncing...
              </>
            ) : (
              <>
                <FiRefreshCw className="h-4 w-4" />
                Sync badges
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {syncError && !error && (
        <div className="rounded-2xl border border-yellow-400/40 bg-yellow-400/10 px-4 py-3 text-sm text-yellow-100">
          {syncError}
        </div>
      )}

      {content}
    </div>
  );
}
