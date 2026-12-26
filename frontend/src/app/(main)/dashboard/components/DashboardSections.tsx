"use client";

import React, { useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";

import { FOCUS_RING } from "@/components/ui/a11y";
import {
  BsChatDots, FiActivity, FiAlertTriangle, FiArrowRight, FiAward,
  FiCalendar, FiClock, FiHeart, FiMessageSquare, FiRefreshCw,
  FiShield, FiTrendingUp,
} from "@/icons";
import type { UserProfileOverviewResponse } from "@/types/profile";

import {
  getJournalStatsErrorSnapshot,
  subscribeJournalStatsError,
  triggerJournalStatsRetry,
} from "../hooks/useDashboardData";
import type { DashboardTimelineEntry, JournalStats, QuickAction } from "../types";
import { DashboardBentoCard, JournalWidget, QuickActionCard } from "./DashboardWidgets";

const QUICK_ACTIONS: QuickAction[] = [
  {
    href: "/appointments",
    label: "Book counselling",
    description: "Reserve a slot with UGM support team.",
    icon: <FiCalendar className="h-5 w-5" />,
  },
  {
    href: "/peer-support",
    label: "Messages & peer support",
    description: "Chat with a peer supporter or your counselor.",
    icon: <FiMessageSquare className="h-5 w-5" />,
  },
  {
    href: "/resources",
    label: "Help & safety",
    description: "Find support contacts and guidance quickly.",
    icon: <FiShield className="h-5 w-5" />,
  },
];

export const AikaHeroBanner = React.memo(function AikaHeroBanner({
  firstName,
  proactiveUnreadCount,
  reduceMotion,
}: {
  firstName: string;
  proactiveUnreadCount: number;
  reduceMotion: boolean;
}) {
  return (
    <motion.div
      initial={reduceMotion ? undefined : { opacity: 0, y: 10 }}
      animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      transition={reduceMotion ? undefined : { duration: 0.45, ease: "easeOut" }}
    >
      <Link href="/aika" className={`block rounded-3xl ${FOCUS_RING}`}>
        <div className="group relative overflow-hidden rounded-3xl bg-linear-to-r from-teal-500 via-cyan-500 to-blue-500 p-5 shadow-2xl transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.01] hover:shadow-cyan-500/30 sm:p-6">
          {!reduceMotion && (
            <motion.div
              className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10"
              animate={{ scale: [1, 1.08, 1], opacity: [0.2, 0.35, 0.2] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            />
          )}
          <div className="absolute -bottom-5 -left-5 h-20 w-20 rounded-full bg-white/5" />

          <div className="relative z-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
            <div className="relative shrink-0">
              <div className="h-16 w-16 overflow-hidden rounded-full border-4 border-white/30 shadow-xl sm:h-20 sm:w-20">
                <Image
                  src="/aika-avatar.png"
                  alt="Aika - Your AI Companion"
                  width={80}
                  height={80}
                  className="h-full w-full object-cover"
                  priority
                />
              </div>
              <div className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-white bg-green-400 animate-pulse" />
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold text-white">Talk with Aika</h1>
              <p className="mt-1 text-white/80">
                Your AI companion is ready to listen and support you, {firstName}
              </p>
              {proactiveUnreadCount > 0 && (
                <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-sm font-semibold text-white">
                  <span className="h-2 w-2 rounded-full bg-green-300 animate-pulse" />
                  Aika punya {proactiveUnreadCount > 1 ? `${proactiveUnreadCount} pesan baru` : "pesan baru"} buat kamu
                </p>
              )}
            </div>

            <div className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-teal-600 shadow-lg transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-105 group-hover:shadow-xl sm:w-auto">
              <BsChatDots className="h-5 w-5" aria-hidden="true" />
              <span>Chat Now</span>
              <FiArrowRight className="h-4 w-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-1" aria-hidden="true" />
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
});

export const SupportHubSection = React.memo(function SupportHubSection({
  journalStats,
  reduceMotion,
}: {
  journalStats: JournalStats | null;
  reduceMotion: boolean;
}) {
  const journalStatsError = useSyncExternalStore(
    subscribeJournalStatsError,
    getJournalStatsErrorSnapshot,
    () => null,
  );
  return (
    <motion.div
      initial={reduceMotion ? undefined : { opacity: 0, y: 8 }}
      animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      transition={reduceMotion ? undefined : { duration: 0.45, delay: 0.1 }}
      className="grid gap-4 lg:grid-cols-3"
    >
      {!journalStats && journalStatsError ? (
        <div
          role="alert"
          className="flex flex-col justify-between rounded-2xl border border-red-400/30 bg-red-500/10 p-6 shadow-lg backdrop-blur-sm"
        >
          <div className="flex items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-500/20 text-red-300">
              <FiAlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs uppercase tracking-wide text-red-200/80">Today&apos;s Journal</p>
              <h2 className="mt-0.5 text-base font-semibold text-white">Couldn&apos;t load summary</h2>
              <p className="mt-1 text-sm text-red-100/80">{journalStatsError}</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={triggerJournalStatsRetry}
              className={`inline-flex items-center gap-2 rounded-xl border border-red-300/40 bg-red-500/20 px-4 py-2 text-sm font-medium text-red-100 transition-[background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-red-500/30 ${FOCUS_RING}`}
            >
              <FiRefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </button>
            <Link
              href="/journaling"
              className={`inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-white transition-[background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/10 ${FOCUS_RING}`}
            >
              Open Journal
            </Link>
          </div>
        </div>
      ) : (
        <JournalWidget stats={journalStats} />
      )}
      <DashboardBentoCard className="lg:col-span-2" reduceMotion={reduceMotion}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-white/50">Your support hub</p>
            <h2 className="mt-1 text-2xl font-semibold text-white">What do you need right now?</h2>
            <p className="mt-2 max-w-xl text-sm text-white/70">
              Start with a path that fits your current state: quick emotional support, scheduled counselling, or private reflection.
            </p>
          </div>
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-400/20 text-rose-300">
            <FiHeart className="h-6 w-6" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {QUICK_ACTIONS.map((action, index) => {
            const spanFull = QUICK_ACTIONS.length % 2 === 1 && index === QUICK_ACTIONS.length - 1;
            return (
              <div key={action.href} className={spanFull ? "sm:col-span-2" : undefined}>
                <QuickActionCard action={action} />
              </div>
            );
          })}
        </div>
      </DashboardBentoCard>
    </motion.div>
  );
});

export const NextCheckInHeader = React.memo(function NextCheckInHeader({
  firstName,
  reduceMotion,
}: {
  firstName: string;
  reduceMotion: boolean;
}) {
  return (
    <motion.header
      initial={reduceMotion ? undefined : { opacity: 0, y: 8 }}
      animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      transition={reduceMotion ? undefined : { duration: 0.45, delay: 0.1 }}
      className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/3 p-8 shadow-2xl backdrop-blur-md"
    >
      <div className="pointer-events-none absolute -left-10 -top-14 h-40 w-40 rounded-full bg-[#FFCA40]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-12 right-10 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl" />
      <div className="space-y-6">
        <h2 className="text-3xl font-semibold text-white">Ready for your next check-in, {firstName}?</h2>
        <p className="text-sm text-white/70">
          Aika is available anytime. Start a session to sort through what&apos;s on your mind.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/aika" className="w-full sm:w-auto">
            <span className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#FFCA40] px-6 py-3 text-sm font-semibold text-[#001D58] shadow-lg shadow-[#FFCA40]/40 transition hover:bg-[#ffd45c]">
              Talk with Aika now
              <FiArrowRight className="h-4 w-4" />
            </span>
          </Link>
          <Link href="/journaling" className="w-full sm:w-auto">
            <span className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition hover:border-[#FFCA40] hover:text-[#FFCA40] hover:bg-[#FFCA40]/10">
              <span>Log a reflection</span>
              <FiActivity className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </div>
    </motion.header>
  );
});

export const AppointmentsAndActivityGrid = React.memo(function AppointmentsAndActivityGrid({
  profile,
  badgeCount,
  latestBadgeDate,
  timelineEntries,
  upcomingAppointments,
  reduceMotion,
}: {
  profile: UserProfileOverviewResponse | null;
  badgeCount: number | null;
  latestBadgeDate: string | null;
  timelineEntries: DashboardTimelineEntry[];
  upcomingAppointments: DashboardTimelineEntry[];
  reduceMotion: boolean;
}) {
  return (
    <section className="grid gap-6 lg:grid-cols-12">
      <DashboardBentoCard className="lg:col-span-5" reduceMotion={reduceMotion}>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Upcoming appointments</h2>
          <Link
            href="/appointments"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#FFCA40] hover:text-[#ffd45c]"
          >
            Book
            <FiArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 space-y-3">
          {upcomingAppointments.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/2 p-4">
              <p className="text-sm text-white/70">No upcoming appointments yet.</p>
              <p className="mt-1 text-xs text-white/50">
                If you would like guided support this week, reserve a time with counselling team.
              </p>
            </div>
          ) : (
            upcomingAppointments.map((entry, index) => (
              <div
                key={`${entry.timestamp}-${index}`}
                className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/2 p-4 backdrop-blur-sm"
              >
                <span className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFCA40]/15 text-[#FFCA40]">
                  <FiCalendar className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white">{entry.title || "Counselling session"}</p>
                  {entry.description && <p className="mt-1 text-sm text-white/70">{entry.description}</p>}
                  <p className="mt-2 text-xs uppercase tracking-wide text-white/40">{entry.formattedTimestamp}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </DashboardBentoCard>

      <DashboardBentoCard className="lg:col-span-7" reduceMotion={reduceMotion}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Recent activity</h2>
            <p className="text-sm text-white/60">A compact timeline of your momentum this week.</p>
          </div>
          <Link
            href="/profile"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#FFCA40] hover:text-[#ffd45c]"
          >
            View profile
            <FiArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 space-y-4">
          {timelineEntries.length === 0 ? (
            <p className="text-sm text-white/60">No activity yet. Start with a reflection or conversation.</p>
          ) : (
            timelineEntries.map((entry, index) => (
              <div
                key={`${entry.kind}-${entry.timestamp}-${index}`}
                className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/2 p-4 backdrop-blur-sm"
              >
                <span className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFCA40]/15 text-[#FFCA40]">
                  <FiClock className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-white">{entry.title}</p>
                    <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-xs uppercase tracking-wide text-white/60">
                      {entry.kind}
                    </span>
                  </div>
                  {entry.description && <p className="mt-2 text-sm text-white/70">{entry.description}</p>}
                  <p className="mt-2 text-xs uppercase tracking-wide text-white/40">{entry.formattedTimestamp}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </DashboardBentoCard>

      <div className="space-y-6 lg:col-span-5">
        <DashboardBentoCard reduceMotion={reduceMotion}>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Achievements</h2>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFCA40]/20 text-[#FFCA40]">
              <FiAward className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-2 text-sm text-white/60">
            {badgeCount != null
              ? `You have earned ${badgeCount} badge${badgeCount === 1 ? "" : "s"}.`
              : "We're loading your achievements."}
          </p>
          {latestBadgeDate && (
            <p className="mt-1 text-xs uppercase tracking-wide text-white/40">Last badge earned {latestBadgeDate}</p>
          )}
          <Link
            href="/profile"
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:border-[#FFCA40] hover:text-[#FFCA40]"
          >
            View achievements
            <FiArrowRight className="h-4 w-4" />
          </Link>
        </DashboardBentoCard>

        <DashboardBentoCard reduceMotion={reduceMotion}>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Focus for today</h2>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-300">
              <FiTrendingUp className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-2 text-sm text-white/60">
            {profile?.safety.primary_concerns
              ? profile.safety.primary_concerns
              : "Set one gentle intention for today. A short check-in is enough to build momentum."}
          </p>
          <div className="mt-4 space-y-3 text-sm text-white/70">
            <div>
              <p className="text-xs uppercase tracking-wide text-white/50">Preferred check-in cadence</p>
              <p>{profile?.therapy.therapy_frequency ?? "Not set"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-white/50">Support team note</p>
              <p>{profile?.aicare_team_notes ?? "Leave a note on your profile to let us know what you need right now."}</p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-white/2 px-3 py-2 text-xs text-white/60">
            <FiRefreshCw className="h-4 w-4 text-[#FFCA40]" />
            This card updates as your activities and profile insights evolve.
          </div>
        </DashboardBentoCard>
      </div>
    </section>
  );
});
