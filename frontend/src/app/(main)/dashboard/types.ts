import type { ReactNode } from "react";
import type { TimelineEntry } from "@/types/profile";

export interface EarnedBadgeSummary {
  badge_id: number;
  awarded_at: string;
}

export interface JournalStats {
  todayHasEntry: boolean;
  currentStreak: number;
  entriesThisMonth: number;
  recentAffectiveLabel: string | null;
  recentPadSummary: string | null;
}

export type DashboardTimelineEntry = TimelineEntry & { formattedTimestamp: string };

export type QuickAction = {
  href: string;
  label: string;
  description: string;
  icon: ReactNode;
};

export function formatTimestamp(value: string) {
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
}

export function describePadState(valence: number, arousal: number): string {
  if (valence >= 0.2 && arousal >= 0.2) return "Energized Positive";
  if (valence >= 0.2 && arousal <= -0.2) return "Calm Positive";
  if (valence <= -0.2 && arousal >= 0.2) return "Tense Negative";
  if (valence <= -0.2 && arousal <= -0.2) return "Low Negative";
  if (arousal >= 0.3) return "Activated Neutral";
  if (arousal <= -0.3) return "Calm Neutral";
  return "Balanced Neutral";
}

export function formatPadCoordinate(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}`;
}
