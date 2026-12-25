"use client";

import { motion, useReducedMotion } from "framer-motion";

import QuestBoard from "@/components/quests/QuestBoard";
import { useProactiveMessages } from "@/contexts/ProactiveMessagesContext";

import {
  AikaHeroBanner,
  AppointmentsAndActivityGrid,
  NextCheckInHeader,
  SupportHubSection,
} from "./components/DashboardSections";
import { BadgesCard, StreakCard, WellnessTrendCard } from "./components/DashboardWidgets";
import { useDashboardData } from "./hooks/useDashboardData";

export default function DashboardPage() {
  const { unreadCount: proactiveUnreadCount } = useProactiveMessages();
  const reduceMotion = !!useReducedMotion();
  const {
    profile,
    profileLoading,
    profileError,
    badgeCount,
    latestBadgeDate,
    journalStats,
    firstName,
    timelineEntries,
    upcomingAppointments,
  } = useDashboardData();

  if (profileLoading) {
    return (
      <main className="min-h-screen text-white">
        <div className="mx-auto max-w-6xl px-4 pt-24 pb-12">
          <div className="space-y-6">
            <div className="h-32 animate-pulse rounded-3xl bg-white/5" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[...Array(4)].map((_, index) => (
                <div key={index} className="h-24 animate-pulse rounded-2xl bg-white/5" />
              ))}
            </div>
            <div className="h-60 animate-pulse rounded-3xl bg-white/5" />
          </div>
        </div>
      </main>
    );
  }

  if (profileError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#00112e] px-4">
        <div className="max-w-md rounded-2xl border border-white/10 bg-white/5 p-6 text-center text-white">
          <h1 className="text-xl font-semibold">Something went wrong</h1>
          <p className="mt-3 text-sm text-white/70">{profileError}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen text-white">
      <div className="mx-auto max-w-6xl px-4 pt-24 pb-12 space-y-10">
        <AikaHeroBanner
          firstName={firstName}
          proactiveUnreadCount={proactiveUnreadCount}
          reduceMotion={reduceMotion}
        />

        <motion.div
          initial={reduceMotion ? undefined : { opacity: 0, y: 8 }}
          animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
          transition={reduceMotion ? undefined : { duration: 0.45, delay: 0.05 }}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <StreakCard type="current" value={profile?.header.current_streak ?? 0} />
          <StreakCard type="longest" value={profile?.header.longest_streak ?? 0} />
          <WellnessTrendCard score={profile?.header.sentiment_score ?? 0.5} />
          <BadgesCard count={badgeCount} />
        </motion.div>

        <SupportHubSection journalStats={journalStats} reduceMotion={reduceMotion} />

        <NextCheckInHeader firstName={firstName} reduceMotion={reduceMotion} />

        <QuestBoard />

        <AppointmentsAndActivityGrid
          profile={profile}
          badgeCount={badgeCount}
          latestBadgeDate={latestBadgeDate}
          timelineEntries={timelineEntries}
          upcomingAppointments={upcomingAppointments}
          reduceMotion={reduceMotion}
        />
      </div>
    </main>
  );
}
