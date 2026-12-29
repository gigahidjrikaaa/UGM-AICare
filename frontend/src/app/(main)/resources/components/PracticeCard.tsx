"use client";

import React from "react";
import Link from "next/link";
import { FiArrowRight, FiCheckCircle, FiWind } from "react-icons/fi";

import {
  SanctuaryBadge,
  SanctuaryCard,
} from "@/components/ui/SanctuaryPrimitives";
import {
  FOCUS_RING,
  SANCTUARY_MOTION,
} from "@/lib/designSystem";

import type { PracticeCardProps } from "../data";

export const PracticeCard = React.memo(function PracticeCard({
  title,
  duration,
  goal,
  steps,
  cta,
}: PracticeCardProps) {
  return (
    <SanctuaryCard padding="md" className="flex h-full flex-col">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#6EC4A7]/25 bg-[#6EC4A7]/12 text-[#6EC4A7]">
          <FiWind className="h-4.5 w-4.5" aria-hidden="true" />
        </div>
        <div className="min-w-0 space-y-1.5">
          <h3 className="text-base font-semibold leading-snug text-white">
            {title}
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <SanctuaryBadge tone="sage">{duration}</SanctuaryBadge>
            <span className="text-xs text-slate-400">{goal}</span>
          </div>
        </div>
      </div>

      <ol className="mt-5 grow space-y-2.5 border-t border-white/10 pt-4 text-sm text-[#EFE6D5]/90">
        {steps.map((step) => (
          <li key={step} className="flex items-start gap-2.5">
            <FiCheckCircle
              className="mt-1 h-3.5 w-3.5 shrink-0 text-[#6EC4A7]"
              aria-hidden="true"
            />
            <span className="leading-relaxed">{step}</span>
          </li>
        ))}
      </ol>

      {cta ? (
        <div className="mt-5 pt-2">
          <Link
            href={cta.href}
            className={`inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#6EC4A7]/30 bg-[#6EC4A7]/10 px-4 py-2 text-sm font-semibold text-[#B8E6D6] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#6EC4A7]/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#6EC4A7]/18 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
          >
            <span>{cta.label}</span>
            <FiArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </SanctuaryCard>
  );
});
