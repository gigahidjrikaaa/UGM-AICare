"use client";

import React, { type ReactNode } from "react";
import Link from "next/link";

import { SanctuaryCard } from "@/components/ui/SanctuaryPrimitives";
import {
  FiArrowRight,
  FiAward,
  FiCheck,
  FiEdit,
  FiFrown,
  FiHeart,
  FiMeh,
  FiSmile,
  FiTrendingUp,
} from "@/icons";
import { useI18n } from "@/i18n/I18nProvider";
import { FOCUS_RING, SANCTUARY_MOTION, SANCTUARY_SURFACES } from "@/lib/designSystem";

import type { JournalStats, QuickAction } from "../types";

export const StreakCard = React.memo(function StreakCard({
  type,
  value,
}: {
  type: "current" | "longest";
  value: number;
}) {
  const { t } = useI18n();
  const isCurrent = type === "current";
  const unit = value === 1 ? t("dashboard.kpi.day", "day") : t("dashboard.kpi.days", "days");

  return (
    <SanctuaryCard padding="sm" className={SANCTUARY_MOTION.surface}>
      <div className="flex items-center gap-3.5">
        <span
          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
            isCurrent
              ? "bg-[#6EC4A7]/12 text-[#6EC4A7]"
              : "bg-[#FFCA40]/12 text-[#FFCA40]"
          }`}
        >
          {isCurrent ? (
            <FiTrendingUp className="h-5 w-5" aria-hidden="true" />
          ) : (
            <FiAward className="h-5 w-5" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-400">
            {isCurrent
              ? t("dashboard.kpi.current_streak", "Current streak")
              : t("dashboard.kpi.personal_best", "Personal best")}
          </p>
          <p className="text-lg font-semibold tabular-nums text-[#F8FAFC]">
            {value} {unit}
          </p>
          <p className={`text-xs ${isCurrent ? "text-[#6EC4A7]" : "text-[#FFCA40]"}`}>
            {isCurrent
              ? value > 0
                ? t("dashboard.kpi.streak_active", "Keep your steady pace.")
                : t("dashboard.kpi.streak_empty", "Check in today to begin.")
              : value > 0
                ? t("dashboard.kpi.best_active", "Longest check-in run so far.")
                : t("dashboard.kpi.best_empty", "Build consistency day by day.")}
          </p>
        </div>
      </div>
    </SanctuaryCard>
  );
});

interface WellnessBand {
  Icon: typeof FiSmile;
  labelKey: string;
  fallback: string;
  text: string;
  bar: string;
  iconBg: string;
}

function getWellnessBand(percentage: number): WellnessBand {
  if (percentage >= 75) {
    return {
      Icon: FiSmile,
      labelKey: "dashboard.kpi.wellness_rested",
      fallback: "Rested",
      text: "text-[#6EC4A7]",
      bar: "bg-[#6EC4A7]",
      iconBg: "bg-[#6EC4A7]/12",
    };
  }
  if (percentage >= 45) {
    return {
      Icon: FiMeh,
      labelKey: "dashboard.kpi.wellness_steady",
      fallback: "Steady",
      text: "text-[#8BB8E8]",
      bar: "bg-[#8BB8E8]",
      iconBg: "bg-[#8BB8E8]/12",
    };
  }
  if (percentage >= 25) {
    return {
      Icon: FiFrown,
      labelKey: "dashboard.kpi.wellness_strained",
      fallback: "Strained",
      text: "text-[#E88D72]",
      bar: "bg-[#E88D72]",
      iconBg: "bg-[#E88D72]/13",
    };
  }
  return {
    Icon: FiHeart,
    labelKey: "dashboard.kpi.wellness_support",
    fallback: "Needs care",
    text: "text-[#E88D72]",
    bar: "bg-[#E88D72]",
    iconBg: "bg-[#E88D72]/13",
  };
}

export const WellnessTrendCard = React.memo(function WellnessTrendCard({ score }: { score: number }) {
  const { t } = useI18n();
  const safeScore = Number.isFinite(score) ? score : 0;
  const percentage = Math.max(0, Math.min(100, Math.round(safeScore * 100)));
  const band = getWellnessBand(percentage);

  return (
    <SanctuaryCard padding="sm" className={SANCTUARY_MOTION.surface}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-slate-400">
            {t("dashboard.kpi.wellness_trend", "Wellness trend")}
          </p>
          <p className={`mt-0.5 text-lg font-semibold ${band.text}`}>
            {t(band.labelKey, band.fallback)}
          </p>
        </div>
        <span
          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${band.iconBg} ${band.text}`}
        >
          <band.Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t("dashboard.kpi.wellness_trend", "Wellness trend")}
        className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/10"
      >
        <div
          className={`h-full w-full origin-left rounded-full ${band.bar} transition-transform duration-[350ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none`}
          style={{ transform: `scaleX(${percentage / 100})` }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
        <span>{t("dashboard.kpi.wellness_basis", "From recent check-ins")}</span>
        <span className={`font-medium tabular-nums ${band.text}`}>{percentage}%</span>
      </div>
    </SanctuaryCard>
  );
});

export const BadgesCard = React.memo(function BadgesCard({ count }: { count: number | null }) {
  const { t } = useI18n();
  const displayCount = count ?? 0;
  const unit =
    displayCount === 1
      ? t("dashboard.kpi.badge_one", "badge")
      : t("dashboard.kpi.badge_many", "badges");

  return (
    <SanctuaryCard padding="sm" className={SANCTUARY_MOTION.surface}>
      <div className="flex items-center gap-3.5">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#FFCA40]/12 text-[#FFCA40]">
          <FiAward className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-400">
            {t("dashboard.kpi.badges", "Milestones earned")}
          </p>
          <p className="text-lg font-semibold tabular-nums text-[#F8FAFC]">
            {count !== null ? displayCount : "--"} {unit}
          </p>
          <p className="text-xs text-[#FFCA40]">
            {displayCount > 0
              ? t("dashboard.kpi.badges_active", "Small steps add up.")
              : t("dashboard.kpi.badges_empty", "Complete a check-in to start.")}
          </p>
        </div>
      </div>
    </SanctuaryCard>
  );
});

export const JournalWidget = React.memo(function JournalWidget({
  stats,
}: {
  stats: JournalStats | null;
}) {
  const { t } = useI18n();

  if (!stats) {
    return (
      <SanctuaryCard padding="md" className="h-full">
        <div className="flex animate-pulse items-center gap-4 motion-reduce:animate-none">
          <div className="h-12 w-12 shrink-0 rounded-xl bg-[#021029]/80" />
          <div className="flex-1 space-y-2.5">
            <div className="h-3.5 w-24 rounded bg-[#021029]/80" />
            <div className="h-5 w-32 rounded bg-[#021029]/80" />
          </div>
        </div>
        <div className="mt-6 grid grid-cols-3 gap-2.5 animate-pulse motion-reduce:animate-none">
          {[0, 1, 2].map((index) => (
            <div key={index} className="h-16 rounded-xl bg-[#021029]/80" />
          ))}
        </div>
      </SanctuaryCard>
    );
  }

  return (
    <SanctuaryCard padding="md" className="flex h-full flex-col justify-between">
      <div className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                stats.todayHasEntry
                  ? "bg-[#6EC4A7]/12 text-[#6EC4A7]"
                  : "bg-[#8BB8E8]/12 text-[#8BB8E8]"
              }`}
            >
              {stats.todayHasEntry ? (
                <FiCheck className="h-5 w-5" aria-hidden="true" />
              ) : (
                <FiEdit className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="text-xs font-medium text-slate-400">
                {t("dashboard.journal.title", "Today's journal")}
              </p>
              <h3 className="text-base font-semibold text-[#F8FAFC]">
                {stats.todayHasEntry
                  ? t("dashboard.journal.done", "Logged for today")
                  : t("dashboard.journal.pending", "Space is open")}
              </h3>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className={`${SANCTUARY_SURFACES.well} p-3 text-center`}>
            <p className="text-xl font-semibold tabular-nums text-[#F8FAFC]">
              {stats.currentStreak}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {t("dashboard.journal.stat_streak", "Streak")}
            </p>
          </div>
          <div className={`${SANCTUARY_SURFACES.well} p-3 text-center`}>
            <p className="text-xl font-semibold tabular-nums text-[#F8FAFC]">
              {stats.entriesThisMonth}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {t("dashboard.journal.stat_month", "Month")}
            </p>
          </div>
          <div className={`${SANCTUARY_SURFACES.well} flex flex-col justify-center p-2.5 text-center`}>
            <p className="text-xs font-medium leading-tight text-[#8BB8E8]">
              {stats.recentAffectiveLabel || "—"}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              {t("dashboard.journal.stat_state", "State")}
            </p>
          </div>
        </div>

        {stats.recentPadSummary && (
          <p className="text-xs tabular-nums text-slate-400">{stats.recentPadSummary}</p>
        )}
      </div>

      <Link
        href="/journaling"
        className={`mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-transparent px-4 py-2.5 text-sm font-semibold text-[#F8FAFC] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#8BB8E8]/40 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.04] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
      >
        <span>
          {stats.todayHasEntry
            ? t("dashboard.journal.open", "Open journal")
            : t("dashboard.journal.write", "Write reflection")}
        </span>
        <FiArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </SanctuaryCard>
  );
});

export const QuickActionCard = React.memo(function QuickActionCard({
  action,
}: {
  action: QuickAction;
}) {
  const { t } = useI18n();

  return (
    <Link
      href={action.href}
      className={`group flex min-h-12 items-center justify-between gap-4 px-2 py-3.5 rounded-xl [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.03] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#021029]/80 text-[#8BB8E8]">
          {action.icon}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#F8FAFC]">{action.label}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{action.description}</p>
        </div>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#FFCA40]">
        <span>{t("dashboard.support.action_cta", "Open")}</span>
        <FiArrowRight
          className="h-3.5 w-3.5 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </span>
    </Link>
  );
});

export function DashboardBentoCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
  reduceMotion?: boolean;
}) {
  return (
    <SanctuaryCard padding="md" className={className}>
      {children}
    </SanctuaryCard>
  );
}
