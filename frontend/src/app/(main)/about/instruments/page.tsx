"use client";

import { motion } from "framer-motion";
import { InformationCircleIcon } from "@heroicons/react/24/outline";
import Link from "next/link";

import {
  SanctuaryBadge,
  SanctuaryCard,
  type SanctuaryTone,
} from "@/components/ui/SanctuaryPrimitives";
import { useI18n } from "@/i18n/I18nProvider";
import {
  SANCTUARY_CONTROLS,
  SANCTUARY_EASING,
  SANCTUARY_LAYOUT,
  SANCTUARY_MOTION,
} from "@/lib/designSystem";
import {
  DIMENSION_LABELS,
  INSTRUMENT_CONFIG,
  type ScreeningDimension,
} from "@/types/admin/screening";

const DIMENSION_TONE: Record<ScreeningDimension, SanctuaryTone> = {
  depression: "mist",
  anxiety: "mist",
  stress: "terracotta",
  sleep: "mist",
  social: "mist",
  academic: "gold",
  self_worth: "sage",
  substance: "mist",
  crisis: "terracotta",
};

export default function AboutInstrumentsPage() {
  const { t } = useI18n();

  return (
    <div className="relative min-h-screen bg-transparent pt-24 pb-20 text-white">
      <div className={`${SANCTUARY_LAYOUT.container} space-y-14 lg:space-y-16`}>
        <motion.header
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: SANCTUARY_EASING }}
          className="mx-auto max-w-2xl space-y-4 text-center"
        >
          <h1 className="text-balance text-3xl font-bold tracking-tight text-white sm:text-5xl">
            {t("instruments.title_lead")}{" "}
            <span className="text-[#FFCA40]">{t("instruments.title_highlight")}</span>
          </h1>
          <p className="text-base leading-relaxed text-[#EFE6D5]/85 sm:text-lg">
            {t("instruments.description")}
          </p>
        </motion.header>

        <SanctuaryCard as="section" padding="lg">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]">
              <InformationCircleIcon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">
                {t("instruments.method_title")}
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-300">
                {t("instruments.method_desc")}
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Object.entries(INSTRUMENT_CONFIG).map(([dim, info]) => {
              const dimension = dim as ScreeningDimension;
              const tone = DIMENSION_TONE[dimension] ?? "mist";
              return (
                <div
                  key={dim}
                  className={`flex flex-col rounded-xl bg-[#021029]/70 p-5 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#021029]/90 ${SANCTUARY_MOTION.surface}`}
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <SanctuaryBadge
                      tone={tone}
                      className="font-mono font-semibold tabular-nums"
                    >
                      {info.code}
                    </SanctuaryBadge>
                    <span className="text-xs font-medium text-slate-400">
                      {DIMENSION_LABELS[dimension] || dim}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold leading-snug text-white">
                    {info.name}
                  </h3>
                  <p className="mt-2 grow text-sm leading-relaxed text-slate-300">
                    {info.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <span className="text-xs text-slate-400">
                      {t("instruments.reference_label")}
                    </span>
                    <span className="text-right text-xs font-medium text-[#EFE6D5]/90">
                      {info.reference}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </SanctuaryCard>

        <div className="flex justify-center">
          <Link href="/about" className={SANCTUARY_CONTROLS.btnSecondary}>
            {t("instruments.back_to_about")}
          </Link>
        </div>
      </div>
    </div>
  );
}
