"use client";

import React, { type ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";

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

import type { JournalStats, QuickAction } from "../types";

export const StreakCard = React.memo(function StreakCard({
  type,
  value,
}: {
  type: "current" | "longest";
  value: number;
}) {
  const isCurrent = type === "current";

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#04112E]/85 p-4 shadow-lg transition-[border-color,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-[#FFCA40]/35 hover:bg-[#071A42]/85">
      <div className="flex items-center gap-4">
        <span
          className={`inline-flex h-12 w-12 items-center justify-center rounded-xl text-xl ${
            isCurrent
              ? "bg-orange-500/20 text-orange-400 shadow-lg shadow-orange-500/10"
              : "bg-[#75BFFF]/20 text-[#75BFFF] shadow-lg shadow-[#75BFFF]/10"
          }`}
        >
          {isCurrent ? <FiTrendingUp /> : <FiAward />}
        </span>
        <div>
          <p className="text-xs uppercase tracking-wide text-white/60">
            {isCurrent ? "Current Streak" : "Personal Best"}
          </p>
          <p className="text-lg font-bold text-white">
            {value} {value === 1 ? "day" : "days"}
          </p>
          <p className={`text-xs font-medium ${isCurrent ? "text-orange-400" : "text-[#75BFFF]"}`}>
            {isCurrent
              ? value > 0
                ? "Keep your streak going."
                : "Check in today to start one."
              : value > 0
                ? "Your longest streak so far."
                : "Check in daily to set one."}
          </p>
        </div>
      </div>
    </div>
  );
});

const WELLNESS_COLOR_MAP: Record<string, { text: string; bar: string; bg: string }> = {
  emerald: { text: "text-emerald-400", bar: "bg-emerald-400", bg: "bg-emerald-500/20" },
  green: { text: "text-green-400", bar: "bg-green-400", bg: "bg-green-500/20" },
  yellow: { text: "text-yellow-400", bar: "bg-yellow-400", bg: "bg-yellow-500/20" },
  orange: { text: "text-orange-400", bar: "bg-orange-400", bg: "bg-orange-500/20" },
  rose: { text: "text-rose-400", bar: "bg-rose-400", bg: "bg-rose-500/20" },
};

function getWellnessBand(percentage: number) {
  if (percentage >= 80) return { Icon: FiSmile, label: "Thriving", color: "emerald" };
  if (percentage >= 60) return { Icon: FiSmile, label: "Doing Well", color: "green" };
  if (percentage >= 40) return { Icon: FiMeh, label: "Balanced", color: "yellow" };
  if (percentage >= 20) return { Icon: FiFrown, label: "Could Be Better", color: "orange" };
  return { Icon: FiHeart, label: "Need Support", color: "rose" };
}

export const WellnessTrendCard = React.memo(function WellnessTrendCard({ score }: { score: number }) {
  const percentage = Math.round(score * 100);
  const wellnessBand = getWellnessBand(percentage);
  const colors = WELLNESS_COLOR_MAP[wellnessBand.color];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#04112E]/85 p-4 shadow-lg transition-[border-color,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-[#FFCA40]/35 hover:bg-[#071A42]/85">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-xs uppercase tracking-wide text-white/60">Wellness Trend</p>
          <p className={`mt-1 text-lg font-bold ${colors.text}`}>{wellnessBand.label}</p>
        </div>
        <span className={`inline-flex h-12 w-12 items-center justify-center rounded-xl text-xl ${colors.bg} ${colors.text}`}>
          <wellnessBand.Icon />
        </span>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full w-full origin-left rounded-full ${colors.bar} transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]`}
          style={{ transform: `scaleX(${Math.max(0, Math.min(100, percentage)) / 100})` }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-white/50">
        <span>Based on your conversations</span>
        <span className={`font-medium ${colors.text}`}>{percentage}%</span>
      </div>
    </div>
  );
});

export const BadgesCard = React.memo(function BadgesCard({ count }: { count: number | null }) {
  const displayCount = count ?? 0;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#04112E]/85 p-4 shadow-lg transition-[border-color,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-[#FFCA40]/35 hover:bg-[#071A42]/85">
      <div className="flex items-center gap-4">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFCA40]/20 text-[#FFCA40] shadow-lg shadow-[#FFCA40]/10">
          <FiAward className="h-6 w-6" />
        </span>
        <div>
          <p className="text-xs uppercase tracking-wide text-white/60">Badges Earned</p>
          <p className="text-lg font-bold text-white">
            {count !== null ? displayCount : "--"} {displayCount === 1 ? "badge" : "badges"}
          </p>
          <p className="text-xs font-medium text-[#FFCA40]">
            {displayCount > 0 ? "Keep earning them." : "Earn your first badge."}
          </p>
        </div>
      </div>
    </div>
  );
});

export const JournalWidget = React.memo(function JournalWidget({ stats }: { stats: JournalStats | null }) {
  if (!stats) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/3 p-4 shadow-lg backdrop-blur-sm transition-[border-color,background-color] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-[#FFCA40]/30 hover:bg-white/5">
        <div className="animate-pulse flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-white/10" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-32 bg-white/10 rounded" />
            <div className="h-3 w-24 bg-white/10 rounded" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <Link
      href="/journaling"
      className="group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-[#FFCA40]/25 bg-[#04112E]/85 p-6 shadow-xl transition-[border-color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-[#FFCA40]/50 hover:-translate-y-0.5"
    >
      <div className="pointer-events-none absolute -right-6 -top-6 h-32 w-32 rounded-full bg-[#FFCA40]/10 blur-3xl" />

      <div className="relative flex h-full flex-col justify-between gap-6">
        <div>
          <div className="flex items-start justify-between mb-5">
            <div className="flex items-center gap-3">
              <div
                className={`h-14 w-14 rounded-xl flex items-center justify-center text-xl shadow-lg ${
                  stats.todayHasEntry
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-[#FFCA40]/15 text-[#FFCA40]"
                }`}
              >
                {stats.todayHasEntry ? <FiCheck className="h-6 w-6" /> : <FiEdit className="h-6 w-6" />}
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-white/60">Today&apos;s Journal</p>
                <h3 className="text-lg font-bold text-white">
                  {stats.todayHasEntry ? "Done for today" : "Not yet"}
                </h3>
              </div>
            </div>
            <div className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center group-hover:bg-[#FFCA40] transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]">
              <FiArrowRight className="h-5 w-5 text-white/60 group-hover:text-[#001D58] transition-colors" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="text-center bg-[#071A42]/80 border border-white/10 rounded-xl p-3">
              <p className="text-2xl font-bold text-white tabular-nums">{stats.currentStreak}</p>
              <p className="text-xs text-white/60 uppercase tracking-wide">Streak</p>
            </div>
            <div className="text-center bg-[#071A42]/80 border border-white/10 rounded-xl p-3">
              <p className="text-2xl font-bold text-white tabular-nums">{stats.entriesThisMonth}</p>
              <p className="text-xs text-white/60 uppercase tracking-wide">Month</p>
            </div>
            <div className="text-center bg-[#071A42]/80 border border-white/10 rounded-xl p-3">
              <p className="text-xs font-semibold text-white leading-tight min-h-8 flex items-center justify-center text-center">
                {stats.recentAffectiveLabel || "—"}
              </p>
              <p className="text-xs text-white/60 uppercase tracking-wide">State</p>
              {stats.recentPadSummary && (
                <p className="mt-1 text-xs text-white/55">{stats.recentPadSummary}</p>
              )}
            </div>
          </div>
        </div>

        <span className="w-full flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold transition-[background-color,color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] bg-[#FFCA40]/15 text-[#FFCA40] border border-[#FFCA40]/30 group-hover:bg-[#FFCA40] group-hover:text-[#001D58]">
          {stats.todayHasEntry ? "View Journal" : "Write Now"}
          <FiArrowRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
});

export const QuickActionCard = React.memo(function QuickActionCard({ action }: { action: QuickAction }) {
  return (
    <Link
      href={action.href}
      className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#071A42]/75 p-4 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-[#FFCA40]/45 hover:bg-[#0A2254]/85"
    >
      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#FFCA40]">
          {action.icon}
        </span>
        <div>
          <p className="text-base font-semibold text-white">{action.label}</p>
          <p className="text-sm text-white/60 group-hover:text-white/80">{action.description}</p>
        </div>
      </div>
      <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[#FFCA40]">
        Get started
        <FiArrowRight className="h-4 w-4" />
      </span>
    </Link>
  );
});

export function DashboardBentoCard({
  children,
  className,
  reduceMotion,
}: {
  children: ReactNode;
  className?: string;
  reduceMotion: boolean;
}) {
  return (
    <motion.div
      initial={reduceMotion ? undefined : { opacity: 0, y: 8 }}
      animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      transition={reduceMotion ? undefined : { duration: 0.35, ease: "easeOut" }}
      whileHover={reduceMotion ? undefined : { y: -2 }}
      className={`relative overflow-hidden rounded-3xl border border-white/10 bg-[#04112E]/85 p-6 shadow-xl ${className ?? ""}`}
    >
      {children}
    </motion.div>
  );
}
