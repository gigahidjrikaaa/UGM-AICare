"use client";

import type { ComponentType } from 'react';
import Link from 'next/link';
import {
  ArrowScribbleGlyph,
  BridgeGlyph,
  ShieldWaveGlyph,
  ThreadGlyph,
} from '@/components/landing/CustomGlyphs';
import {
  PATHWAY_LANES,
  PRIVACY_LEDGER_ITEMS,
} from '@/components/landing/landingData';
import {
  LANDING_CONTAINER,
  MOTION_TRANSITION,
  SECTION_EYEBROW,
  SECTION_H2,
  SURFACE_FRAME,
  TOP_GOLD_HAIRLINE,
} from '@/components/landing/landingTokens';
import { FOCUS_RING } from '@/components/ui/a11y';
import { useI18n } from '@/i18n/I18nProvider';
import { IMMEDIATE_HELP_CONTACTS } from '@/lib/crisisContacts';

type LaneId = (typeof PATHWAY_LANES)[number]['id'];

const LANE_GLYPHS: Record<LaneId, ComponentType<{ className?: string }>> = {
  triage: ThreadGlyph,
  review: ShieldWaveGlyph,
  handoff: BridgeGlyph,
};

/**
 * Editorial Safety & Privacy Architecture section.
 * Presents the 3-lane opt-in GMC referral pipeline, the privacy/boundary ledger,
 * and direct clickable 24-hour emergency and campus contacts.
 */
export default function SafetyArchitectureSection() {
  const { t, locale } = useI18n();

  return (
    <section
      id="alur-keselamatan"
      className="scroll-mt-20 border-t border-white/[0.08] py-20 lg:py-24 bg-transparent"
    >
      <div className={LANDING_CONTAINER}>
        {/* Section Header */}
        <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <p className={SECTION_EYEBROW}>
              {t('landing.pathway.eyebrow', 'Keselamatan & Privasi')}
            </p>
            <h2 className={SECTION_H2}>
              {t(
                'landing.pathway.heading',
                'Alur rujukan konseling GMC dan kontrol privasi',
              )}
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-slate-300">
            {t(
              'landing.pathway.subtitle',
              'Catatan percakapan tetap privat di akunmu. Ringkasan hanya dikirim ke konselor GMC jika kamu menekan setuju.',
            )}
          </p>
        </div>

        {/* Part A: 3-Lane Opt-In Referral Pipeline */}
        <div className={SURFACE_FRAME}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#021029]/80 px-5 py-3 text-xs">
            <span className="font-mono uppercase tracking-[0.12em] text-slate-300">
              {t('landing.pathway.topbar', 'Alur rujukan opt-in')}
            </span>
            <span className="font-medium text-[#75BFFF]">
              {t(
                'landing.pathway.status_badge',
                'Bawaan: Privat · Rujukan: Opt-in',
              )}
            </span>
          </div>

          <ol className="grid grid-cols-1 divide-y divide-white/10 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
            {PATHWAY_LANES.map((lane) => {
              const Glyph = LANE_GLYPHS[lane.id];
              return (
                <li
                  key={lane.id}
                  className="flex flex-col gap-4 p-6 sm:p-7"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-medium tabular-nums text-[#FFCA40]">
                      {lane.index}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#021029]/80 text-[#75BFFF]">
                      <Glyph className="h-4.5 w-4.5" />
                    </span>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-base font-semibold leading-snug text-white">
                      {t(lane.titleKey, lane.titleFallback)}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-300">
                      {t(lane.descKey, lane.descFallback)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Part B: Privacy Ledger & 24-Hour Crisis Panel */}
        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left: 3-Row Hairline Privacy & Boundary Ledger */}
          <div className="lg:col-span-7">
            <h3 className="mb-4 text-sm font-semibold text-white">
              {t('landing.pathway.ledger.title', 'Privasi data dan batas layanan')}
            </h3>
            <dl className="divide-y divide-white/10 border-y border-white/10">
              {PRIVACY_LEDGER_ITEMS.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-12 sm:gap-6"
                >
                  <dt className="text-sm font-semibold text-white sm:col-span-4">
                    {t(item.labelKey, item.labelFallback)}
                  </dt>
                  <dd className="text-sm leading-relaxed text-slate-300 sm:col-span-8">
                    {t(item.textKey, item.textFallback)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Right: 24-Hour Emergency & Campus Panel */}
          <aside className={`${SURFACE_FRAME} lg:col-span-5`}>
            <div className={TOP_GOLD_HAIRLINE} aria-hidden="true" />
            <div className="space-y-4 p-5 sm:p-6">
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-white">
                  {t(
                    'landing.pathway.crisis.title',
                    'Jalur darurat dan kampus (24 jam)',
                  )}
                </h3>
                <p className="text-xs leading-relaxed text-slate-300">
                  {t(
                    'landing.pathway.crisis.subtitle',
                    'Tautan telepon langsung ke petugas manusia.',
                  )}
                </p>
              </div>

              <div className="space-y-2.5">
                {IMMEDIATE_HELP_CONTACTS.map((contact) => {
                  const label =
                    locale === 'en' ? contact.shortLabel : contact.title;
                  const extensionHint =
                    locale === 'en'
                      ? contact.extensionHintEn
                      : contact.extensionHintId;

                  return (
                    <a
                      key={contact.id}
                      href={contact.telHref}
                      className={`min-h-12 flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#021029]/85 px-4 py-3 active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/45 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 ${MOTION_TRANSITION} ${FOCUS_RING}`}
                    >
                      <div className="min-w-0">
                        <span className="block truncate text-sm font-medium text-white">
                          {label}
                        </span>
                        {extensionHint ? (
                          <span className="block text-xs text-slate-400">
                            {extensionHint}
                          </span>
                        ) : null}
                      </div>
                      <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-[#FFCA40]">
                        {contact.displayPhone}
                      </span>
                    </a>
                  );
                })}
              </div>

              <div className="border-t border-white/[0.08] pt-3">
                <Link
                  href="/resources"
                  className={`inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-white underline decoration-white/30 underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:decoration-[#FFCA40]/60 ${MOTION_TRANSITION} ${FOCUS_RING}`}
                >
                  {t(
                    'landing.pathway.crisis.resources_cta',
                    'Lihat jadwal GMC & kontak lengkap',
                  )}
                  <ArrowScribbleGlyph className="h-4 w-4 shrink-0" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
