"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";

import apiClient, { fetchUserProfileOverview } from "@/services/api";
import type { JournalEntryItem } from "@/types/api";
import type { UserProfileOverviewResponse } from "@/types/profile";

import {
  describePadState,
  formatPadCoordinate,
  formatTimestamp,
  type DashboardTimelineEntry,
  type EarnedBadgeSummary,
  type JournalStats,
} from "../types";

type ErrorListener = () => void;

let currentJournalStatsError: string | null = null;
let currentJournalStatsRetry: (() => void) | null = null;
const journalStatsErrorListeners = new Set<ErrorListener>();

function setSharedJournalStatsError(next: string | null) {
  currentJournalStatsError = next;
  journalStatsErrorListeners.forEach((listener) => listener());
}

export function subscribeJournalStatsError(listener: ErrorListener) {
  journalStatsErrorListeners.add(listener);
  return () => {
    journalStatsErrorListeners.delete(listener);
  };
}

export function getJournalStatsErrorSnapshot(): string | null {
  return currentJournalStatsError;
}

export function triggerJournalStatsRetry() {
  currentJournalStatsRetry?.();
}

export function useDashboardData() {
  const [profile, setProfile] = useState<UserProfileOverviewResponse | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [badgeCount, setBadgeCount] = useState<number | null>(null);
  const [latestBadgeDate, setLatestBadgeDate] = useState<string | null>(null);
  const [journalStats, setJournalStats] = useState<JournalStats | null>(null);
  const [journalStatsError, setJournalStatsError] = useState<string | null>(null);

  useEffect(() => {
    async function loadProfile() {
      setProfileLoading(true);
      setProfileError(null);
      try {
        try {
          await apiClient.post("/profile/refresh-stats");
        } catch (error) {
          console.warn("Failed to refresh user stats (non-critical)", error);
        }
        const result = await fetchUserProfileOverview();
        setProfile(result);
      } catch (error) {
        console.error("Failed to load dashboard overview", error);
        setProfileError("We couldn't load your dashboard. Please try again later.");
      } finally {
        setProfileLoading(false);
      }
    }

    loadProfile().catch(() => {
      /* handled above */
    });
  }, []);

  useEffect(() => {
    async function loadBadges() {
      try {
        const { data } = await apiClient.get<EarnedBadgeSummary[]>("/profile/my-badges");
        setBadgeCount(data.length);
        if (data.length) {
          const latest = data
            .slice()
            .sort((a, b) => new Date(b.awarded_at).getTime() - new Date(a.awarded_at).getTime())[0];
          setLatestBadgeDate(formatTimestamp(latest.awarded_at));
        }
      } catch (error) {
        console.error("Failed to load badge summary", error);
        toast.error("Could not load your achievement summary");
      }
    }

    loadBadges().catch(() => {
      /* handled above */
    });
  }, []);

  const loadJournalStats = useCallback(async () => {
    setJournalStatsError(null);
    setSharedJournalStatsError(null);
    try {
      const today = new Date();
      const currentMonth = today.getMonth();
      const currentYear = today.getFullYear();
      const monthStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}`;

      const [activityResponse, entriesResponse] = await Promise.all([
        apiClient.get<{
          summary: { [dateStr: string]: { hasJournal: boolean; hasConversation: boolean } };
          currentStreak: number;
          longestStreak: number;
        }>(`/activity-summary/?month=${monthStr}`),
        apiClient.get<JournalEntryItem[]>("/journal/"),
      ]);

      const todayStr = today.toISOString().split("T")[0];
      const todayHasEntry = activityResponse.data.summary[todayStr]?.hasJournal || false;
      const entriesThisMonth = Object.values(activityResponse.data.summary).filter((d) => d.hasJournal).length;

      let recentAffectiveLabel: string | null = null;
      let recentPadSummary: string | null = null;
      if (entriesResponse.data && entriesResponse.data.length > 0) {
        const sortedEntries = entriesResponse.data.sort(
          (a, b) => new Date(b.entry_date).getTime() - new Date(a.entry_date).getTime(),
        );
        const latestEntry = sortedEntries[0];

        if (typeof latestEntry.valence === "number" && typeof latestEntry.arousal === "number") {
          recentAffectiveLabel = describePadState(latestEntry.valence, latestEntry.arousal);
          recentPadSummary = `V ${formatPadCoordinate(latestEntry.valence)} · A ${formatPadCoordinate(latestEntry.arousal)}`;
        }
      }

      setJournalStats({
        todayHasEntry,
        currentStreak: activityResponse.data.currentStreak || 0,
        entriesThisMonth,
        recentAffectiveLabel,
        recentPadSummary,
      });
    } catch (error) {
      console.error("Failed to load journal stats", error);
      const message = "We couldn't load your journal summary right now.";
      setJournalStatsError(message);
      setSharedJournalStatsError(message);
      toast.error("Could not load your journal summary");
    }
  }, []);

  useEffect(() => {
    currentJournalStatsRetry = () => {
      void loadJournalStats();
    };
    void loadJournalStats();
    return () => {
      if (currentJournalStatsRetry) {
        currentJournalStatsRetry = null;
      }
      setSharedJournalStatsError(null);
    };
  }, [loadJournalStats]);

  const firstName = useMemo(() => {
    if (!profile) return "Friend";
    const preferred = profile.header.preferred_name ?? profile.header.full_name ?? "";
    if (!preferred) return "Friend";
    return preferred.split(" ")[0];
  }, [profile]);

  const timeline = profile?.timeline;

  const timelineEntries: DashboardTimelineEntry[] = useMemo(() => {
    if (!timeline?.length) return [];
    return timeline.slice(0, 4).map((entry) => ({
      ...entry,
      formattedTimestamp: formatTimestamp(entry.timestamp),
    }));
  }, [timeline]);

  const upcomingAppointments: DashboardTimelineEntry[] = useMemo(() => {
    if (!timeline?.length) return [];
    const now = new Date();
    return timeline
      .filter((entry) => entry.kind === "appointment" && new Date(entry.timestamp).getTime() > now.getTime())
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      .slice(0, 3)
      .map((entry) => ({
        ...entry,
        formattedTimestamp: formatTimestamp(entry.timestamp),
      }));
  }, [timeline]);

  return {
    profile,
    profileLoading,
    profileError,
    badgeCount,
    latestBadgeDate,
    journalStats,
    journalStatsError,
    retryJournalStats: loadJournalStats,
    firstName,
    timelineEntries,
    upcomingAppointments,
  };
}
