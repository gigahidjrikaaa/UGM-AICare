"use client";

import Link from "next/link";
import { useReducedMotion } from "framer-motion";

import QuestBoard from "@/components/quests/QuestBoard";
import {
  SanctuaryAlert,
  SanctuaryButton,
  SanctuaryCard,
} from "@/components/ui/SanctuaryPrimitives";
import { useProactiveMessages } from "@/contexts/ProactiveMessagesContext";
import { FiAlertTriangle, FiRefreshCw } from "@/icons";
import { useI18n } from "@/i18n/I18nProvider";
import { SANCTUARY_CONTROLS, SANCTUARY_LAYOUT } from "@/lib/designSystem";

import {
  AikaHeroBanner,
  AppointmentsAndActivityGrid,
  SupportHubSection,
} from "./components/DashboardSections";
import { BadgesCard, StreakCard, WellnessTrendCard } from "./components/DashboardWidgets";
import { useDashboardData } from "./hooks/useDashboardData";

export default function DashboardPage() {
  const { t } = useI18n();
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
      <main className="min-h-screen bg-[#001D58] text-[#F8FAFC]">
        <div
          className={`${SANCTUARY_LAYOUT.container} pt-24 pb-16`}
          role="status"
          aria-label={t("dashboard.loading.label", "Loading your daily sanctuary")}
        >
          <div className="space-y-6 animate-pulse motion-reduce:animate-none">
            <div className="h-36 rounded-2xl border border-white/10 bg-[#04112E]/90" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((index) => (
                <div
                  key={index}
                  className="h-24 rounded-2xl border border-white/10 bg-[#04112E]/90"
                />
              ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="h-64 rounded-2xl border border-white/10 bg-[#04112E]/90" />
              <div className="h-64 rounded-2xl border border-white/10 bg-[#04112E]/90 lg:col-span-2" />
            </div>
            <div className="h-56 rounded-2xl border border-white/10 bg-[#04112E]/90" />
          </div>
        </div>
      </main>
    );
  }

  if (profileError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#001D58] px-4 py-16 text-[#F8FAFC]">
        <SanctuaryCard padding="lg" className="w-full max-w-md space-y-5">
          <SanctuaryAlert tone="terracotta">
            <FiAlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E88D72]" aria-hidden="true" />
            <div>
              <h1 className="text-base font-semibold text-[#F8FAFC]">
                {t("dashboard.error.title", "Unable to load your dashboard")}
              </h1>
              <p className="mt-1 text-sm leading-relaxed text-[#F7C6B6]">{profileError}</p>
            </div>
          </SanctuaryAlert>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <SanctuaryButton
              variant="terracotta"
              size="md"
              onClick={() => window.location.reload()}
              className="w-full sm:w-auto"
            >
              <FiRefreshCw className="h-4 w-4" aria-hidden="true" />
              {t("dashboard.error.retry", "Try again")}
            </SanctuaryButton>
            <Link href="/resources" className={SANCTUARY_CONTROLS.btnSecondary}>
              {t("dashboard.error.resources", "Open campus resources")}
            </Link>
          </div>
        </SanctuaryCard>
      </main>
    );
  }

  return (
    <main className="min-h-screen text-[#F8FAFC]">
      <div className={`${SANCTUARY_LAYOUT.container} space-y-8 pt-24 pb-16`}>
        <AikaHeroBanner
          firstName={firstName}
          proactiveUnreadCount={proactiveUnreadCount}
          reduceMotion={reduceMotion}
        />

        <section
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          aria-label={t("dashboard.kpi.section_label", "Daily wellness summary")}
        >
          <StreakCard type="current" value={profile?.header.current_streak ?? 0} />
          <StreakCard type="longest" value={profile?.header.longest_streak ?? 0} />
          <WellnessTrendCard score={profile?.header.sentiment_score ?? 0.5} />
          <BadgesCard count={badgeCount} />
        </section>

        <SupportHubSection journalStats={journalStats} reduceMotion={reduceMotion} />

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
