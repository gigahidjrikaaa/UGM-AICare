"use client";

import React from "react";
import Link from "next/link";

import { SanctuaryBadge } from "@/components/ui/SanctuaryPrimitives";
import {
  FiArrowRight,
  FiAward,
  FiCalendar,
  FiClock,
  FiRefreshCw,
  FiTrendingUp,
} from "@/icons";
import { useI18n } from "@/i18n/I18nProvider";
import { FOCUS_RING, SANCTUARY_MOTION, SANCTUARY_SURFACES } from "@/lib/designSystem";
import type { UserProfileOverviewResponse } from "@/types/profile";

import type { DashboardTimelineEntry } from "../types";
import { DashboardBentoCard } from "./DashboardWidgets";

/**
 * Appointments, recent activity timeline, achievements, and daily focus grid.
 */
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
  const { t } = useI18n();
  const badgeUnit =
    badgeCount === 1
      ? t("dashboard.kpi.badge_one", "badge")
      : t("dashboard.kpi.badge_many", "badges");

  return (
    <section className="grid gap-6 lg:grid-cols-12">
      <DashboardBentoCard className="lg:col-span-5" reduceMotion={reduceMotion}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[#F8FAFC]">
            {t("dashboard.appointments.title", "Upcoming appointments")}
          </h2>
          <Link
            href="/appointments"
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFD770] ${SANCTUARY_MOTION.control} ${FOCUS_RING}`}
          >
            {t("dashboard.appointments.book", "Book session")}
            <FiArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-4">
          {upcomingAppointments.length === 0 ? (
            <div className={`${SANCTUARY_SURFACES.well} p-4`}>
              <p className="text-sm font-medium text-[#F8FAFC]">
                {t("dashboard.appointments.empty_title", "No upcoming sessions scheduled.")}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                {t(
                  "dashboard.appointments.empty_desc",
                  "Whenever you want human guidance, you can reserve a slot with GMC UGM.",
                )}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {upcomingAppointments.map((entry, index) => (
                <div
                  key={`${entry.timestamp}-${index}`}
                  className="flex items-start gap-3.5 py-3.5 first:pt-1 last:pb-1"
                >
                  <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFCA40]/12 text-[#FFCA40]">
                    <FiCalendar className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#F8FAFC]">
                      {entry.title || t("dashboard.appointments.default_title", "Counseling session")}
                    </p>
                    {entry.description && (
                      <p className="mt-0.5 text-sm leading-relaxed text-slate-300">
                        {entry.description}
                      </p>
                    )}
                    <p className="mt-1 text-xs tabular-nums text-slate-400">
                      {entry.formattedTimestamp}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DashboardBentoCard>

      <DashboardBentoCard className="lg:col-span-7" reduceMotion={reduceMotion}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#F8FAFC]">
              {t("dashboard.activity.title", "Recent activity")}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {t("dashboard.activity.subtitle", "A quiet log of your check-ins this week.")}
            </p>
          </div>
          <Link
            href="/profile"
            className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFD770] ${SANCTUARY_MOTION.control} ${FOCUS_RING}`}
          >
            {t("dashboard.activity.view_profile", "Open profile")}
            <FiArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-4">
          {timelineEntries.length === 0 ? (
            <div className={`${SANCTUARY_SURFACES.well} p-4 text-sm text-slate-400`}>
              {t(
                "dashboard.activity.empty",
                "No activity yet. Begin with a reflection or conversation.",
              )}
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {timelineEntries.map((entry, index) => (
                <div
                  key={`${entry.kind}-${entry.timestamp}-${index}`}
                  className="flex items-start gap-3.5 py-3.5 first:pt-1 last:pb-1"
                >
                  <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#8BB8E8]/12 text-[#8BB8E8]">
                    <FiClock className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#F8FAFC]">{entry.title}</p>
                      <SanctuaryBadge tone="neutral">{entry.kind}</SanctuaryBadge>
                    </div>
                    {entry.description && (
                      <p className="mt-1 text-sm leading-relaxed text-slate-300">
                        {entry.description}
                      </p>
                    )}
                    <p className="mt-1 text-xs tabular-nums text-slate-400">
                      {entry.formattedTimestamp}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DashboardBentoCard>

      <div className="grid gap-6 lg:col-span-12 lg:grid-cols-2">
        <DashboardBentoCard reduceMotion={reduceMotion}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#F8FAFC]">
              {t("dashboard.achievements.title", "Achievements")}
            </h2>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFCA40]/12 text-[#FFCA40]">
              <FiAward className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-300">
            {badgeCount != null
              ? t("dashboard.achievements.count", "You have earned {count} {unit}.")
                  .replace("{count}", String(badgeCount))
                  .replace("{unit}", badgeUnit)
              : t("dashboard.achievements.loading", "Loading your milestones...")}
          </p>
          {latestBadgeDate && (
            <p className="mt-1 text-xs tabular-nums text-slate-400">
              {t("dashboard.achievements.latest", "Latest milestone {date}").replace(
                "{date}",
                latestBadgeDate,
              )}
            </p>
          )}
          <Link
            href="/profile"
            className={`mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-[#F8FAFC] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/40 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.04] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
          >
            {t("dashboard.achievements.cta", "View achievements")}
            <FiArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </DashboardBentoCard>

        <DashboardBentoCard reduceMotion={reduceMotion}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#F8FAFC]">
              {t("dashboard.focus.title", "Focus for today")}
            </h2>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#6EC4A7]/12 text-[#6EC4A7]">
              <FiTrendingUp className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#EFE6D5]">
            {profile?.safety.primary_concerns
              ? profile.safety.primary_concerns
              : t(
                  "dashboard.focus.empty",
                  "Set one gentle intention for today. A short check-in is enough.",
                )}
          </p>
          <div className="mt-4 divide-y divide-white/10 text-sm">
            <div className="py-2.5">
              <p className="text-xs font-medium text-slate-400">
                {t("dashboard.focus.cadence", "Preferred check-in cadence")}
              </p>
              <p className="mt-0.5 text-slate-200">
                {profile?.therapy.therapy_frequency ??
                  t("dashboard.focus.cadence_unset", "Not set yet")}
              </p>
            </div>
            <div className="py-2.5">
              <p className="text-xs font-medium text-slate-400">
                {t("dashboard.focus.note", "Support team note")}
              </p>
              <p className="mt-0.5 text-slate-200">
                {profile?.aicare_team_notes ??
                  t(
                    "dashboard.focus.note_unset",
                    "Add a note on your profile to share what helps you most.",
                  )}
              </p>
            </div>
          </div>
          <div className={`${SANCTUARY_SURFACES.well} mt-3 flex items-center gap-2 px-3 py-2 text-xs text-slate-400`}>
            <FiRefreshCw className="h-3.5 w-3.5 shrink-0 text-[#6EC4A7]" aria-hidden="true" />
            <span>
              {t("dashboard.focus.sync_hint", "Updates automatically from your profile and check-ins.")}
            </span>
          </div>
        </DashboardBentoCard>
      </div>
    </section>
  );
});
