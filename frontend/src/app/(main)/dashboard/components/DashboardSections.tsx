"use client";

import React, { useMemo, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";

import {
  SanctuaryAlert,
  SanctuaryBadge,
  SanctuaryButton,
  SanctuaryCard,
} from "@/components/ui/SanctuaryPrimitives";
import {
  BsChatDots,
  FiActivity,
  FiAlertTriangle,
  FiArrowRight,
  FiCalendar,
  FiHeart,
  FiMessageSquare,
  FiPhone,
  FiRefreshCw,
  FiShield,
} from "@/icons";
import { useI18n } from "@/i18n/I18nProvider";
import { SEJIWA, UGM_CRISIS_CENTER } from "@/lib/crisisContacts";
import {
  FOCUS_RING,
  SANCTUARY_CONTROLS,
  SANCTUARY_EASING,
  SANCTUARY_MOTION,
} from "@/lib/designSystem";

import {
  getJournalStatsErrorSnapshot,
  subscribeJournalStatsError,
  triggerJournalStatsRetry,
} from "../hooks/useDashboardData";
import type { JournalStats, QuickAction } from "../types";
import { DashboardBentoCard, JournalWidget, QuickActionCard } from "./DashboardWidgets";

export { AppointmentsAndActivityGrid } from "./DashboardActivityGrid";

export const AikaHeroBanner = React.memo(function AikaHeroBanner({
  firstName,
  proactiveUnreadCount,
  reduceMotion,
}: {
  firstName: string;
  proactiveUnreadCount: number;
  reduceMotion: boolean;
}) {
  const { t } = useI18n();
  const proactiveText =
    proactiveUnreadCount > 1
      ? t("dashboard.hero.proactive_many", "Aika has {count} new notes for you").replace(
          "{count}",
          String(proactiveUnreadCount),
        )
      : t("dashboard.hero.proactive_one", "Aika has 1 new note for you");

  return (
    <motion.div
      initial={reduceMotion ? undefined : { opacity: 0, y: 10 }}
      animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      transition={reduceMotion ? undefined : { duration: 0.35, ease: SANCTUARY_EASING }}
    >
      <SanctuaryCard accentTop padding="lg">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-6">
          <div className="relative shrink-0">
            <div className="h-16 w-16 overflow-hidden rounded-2xl border border-white/15 sm:h-20 sm:w-20">
              <Image
                src="/aika-human.webp"
                alt="Aika"
                width={80}
                height={80}
                className="h-full w-full object-cover"
                priority
              />
            </div>
            <span
              className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-[#04112E] bg-[#6EC4A7]"
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC] sm:text-3xl">
              {t("dashboard.hero.title", "Talk with Aika")}
            </h1>
            <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-[#EFE6D5] sm:text-base">
              {t(
                "dashboard.hero.subtitle",
                "Your AI companion is ready to listen and support you, {name}.",
              ).replace("{name}", firstName)}
            </p>
            {proactiveUnreadCount > 0 && (
              <div className="mt-3">
                <SanctuaryBadge tone="mist">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#6EC4A7]"
                    aria-hidden="true"
                  />
                  <span>{proactiveText}</span>
                </SanctuaryBadge>
              </div>
            )}
          </div>

          <Link
            href="/aika"
            className={`group w-full shrink-0 sm:w-auto ${SANCTUARY_CONTROLS.btnPrimary}`}
          >
            <BsChatDots className="h-4 w-4" aria-hidden="true" />
            <span>{t("dashboard.hero.cta", "Open Aika chat")}</span>
            <FiArrowRight
              className="h-4 w-4 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </Link>
        </div>
      </SanctuaryCard>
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
  const { t } = useI18n();
  const journalStatsError = useSyncExternalStore(
    subscribeJournalStatsError,
    getJournalStatsErrorSnapshot,
    () => null,
  );

  const quickActions = useMemo<QuickAction[]>(
    () => [
      {
        href: "/appointments",
        label: t("dashboard.support.action_book", "Book counseling"),
        description: t(
          "dashboard.support.action_book_desc",
          "Reserve a session with the GMC UGM team.",
        ),
        icon: <FiCalendar className="h-4 w-4" aria-hidden="true" />,
      },
      {
        href: "/peer-support",
        label: t("dashboard.support.action_peer", "Peer support & messages"),
        description: t(
          "dashboard.support.action_peer_desc",
          "Talk with a trained peer supporter or counselor.",
        ),
        icon: <FiMessageSquare className="h-4 w-4" aria-hidden="true" />,
      },
      {
        href: "/resources",
        label: t("dashboard.support.action_safety", "Help & safety directory"),
        description: t(
          "dashboard.support.action_safety_desc",
          "Find verified crisis lines and grounding guides.",
        ),
        icon: <FiShield className="h-4 w-4" aria-hidden="true" />,
      },
    ],
    [t],
  );

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {!journalStats && journalStatsError ? (
        <SanctuaryCard padding="md" className="flex h-full flex-col justify-between gap-5">
          <SanctuaryAlert tone="terracotta">
            <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E88D72]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#F8FAFC]">
                {t("dashboard.journal.error_title", "Unable to load journal summary")}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#F7C6B6]">{journalStatsError}</p>
            </div>
          </SanctuaryAlert>
          <div className="flex flex-wrap gap-2">
            <SanctuaryButton variant="terracotta" size="sm" onClick={triggerJournalStatsRetry}>
              <FiRefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {t("dashboard.journal.retry", "Retry")}
            </SanctuaryButton>
            <Link
              href="/journaling"
              className={`inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#F8FAFC] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.04] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
            >
              {t("dashboard.journal.open", "Open journal")}
            </Link>
          </div>
        </SanctuaryCard>
      ) : (
        <JournalWidget stats={journalStats} />
      )}

      <DashboardBentoCard
        className="flex flex-col justify-between lg:col-span-2"
        reduceMotion={reduceMotion}
      >
        <div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-[#F8FAFC]">
                {t("dashboard.support.title", "What would help right now?")}
              </h2>
              <p className="mt-1 max-w-[60ch] text-sm leading-relaxed text-slate-400">
                {t(
                  "dashboard.support.subtitle",
                  "Choose a quiet path that fits your energy: scheduled counseling, peer support, or campus help contacts.",
                )}
              </p>
            </div>
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#8BB8E8]/12 text-[#8BB8E8]">
              <FiHeart className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-4 divide-y divide-white/10">
            {quickActions.map((action) => (
              <QuickActionCard key={action.href} action={action} />
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[#E88D72]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#F7C6B6]">
              <FiPhone className="h-3.5 w-3.5 text-[#E88D72]" aria-hidden="true" />
              {t("dashboard.support.crisis_prompt", "Need immediate support?")}
            </span>
            <a
              href={SEJIWA.telHref}
              className={`inline-flex min-h-8 items-center rounded-lg px-2 py-1 font-medium tabular-nums text-[#E88D72] underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:underline ${FOCUS_RING}`}
            >
              {SEJIWA.shortLabel}
            </a>
            <a
              href={UGM_CRISIS_CENTER.telHref}
              className={`inline-flex min-h-8 items-center rounded-lg px-2 py-1 font-medium tabular-nums text-[#E88D72] underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:underline ${FOCUS_RING}`}
            >
              {UGM_CRISIS_CENTER.shortLabel} {UGM_CRISIS_CENTER.displayPhone}
            </a>
          </div>
          <Link
            href="/resources"
            className={`inline-flex min-h-8 items-center gap-1 rounded-lg px-2 py-1 font-medium text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] ${SANCTUARY_MOTION.control} ${FOCUS_RING}`}
          >
            {t("dashboard.support.crisis_all", "All crisis contacts")}
            <FiArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </DashboardBentoCard>
    </div>
  );
});

export const NextCheckInHeader = React.memo(function NextCheckInHeader({
  firstName,
}: {
  firstName: string;
  reduceMotion?: boolean;
}) {
  const { t } = useI18n();

  return (
    <SanctuaryCard as="section" accentTop padding="lg">
      <div className="space-y-5">
        <div>
          <h2 className="text-2xl font-semibold text-[#F8FAFC] sm:text-3xl">
            {t("dashboard.checkin.title", "Ready for your next check-in, {name}?").replace(
              "{name}",
              firstName,
            )}
          </h2>
          <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[#EFE6D5]">
            {t(
              "dashboard.checkin.subtitle",
              "Aika is available anytime. Start a short session to sort through what is on your mind.",
            )}
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/aika" className={SANCTUARY_CONTROLS.btnPrimary}>
            <span>{t("dashboard.checkin.cta_aika", "Open Aika chat")}</span>
            <FiArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/journaling" className={SANCTUARY_CONTROLS.btnSecondary}>
            <span>{t("dashboard.checkin.cta_journal", "Log a reflection")}</span>
            <FiActivity className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </SanctuaryCard>
  );
});
