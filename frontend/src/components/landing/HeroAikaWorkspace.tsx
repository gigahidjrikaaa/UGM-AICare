'use client';

import { useState, type KeyboardEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowScribbleGlyph, CompassGlyph } from '@/components/landing/CustomGlyphs';
import { HERO_SCENARIOS, type HeroScenario } from '@/components/landing/landingData';
import {
  MOTION_TRANSITION,
  SURFACE_FRAME,
  TOP_GOLD_HAIRLINE,
} from '@/components/landing/landingTokens';
import { FOCUS_RING } from '@/components/ui/a11y';
import { useI18n } from '@/i18n/I18nProvider';

export default function HeroAikaWorkspace() {
  const { t } = useI18n();
  const [activeId, setActiveId] = useState<HeroScenario['id']>('thesis');

  const activeIndex = HERO_SCENARIOS.findIndex((candidate) => candidate.id === activeId);
  const scenario = HERO_SCENARIOS[activeIndex >= 0 ? activeIndex : 0];
  const panelId = 'hero-aika-workspace-panel';

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % HERO_SCENARIOS.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + HERO_SCENARIOS.length) % HERO_SCENARIOS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = HERO_SCENARIOS.length - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    const nextScenario = HERO_SCENARIOS[nextIndex];
    setActiveId(nextScenario.id);
    const nextTab = document.getElementById(`hero-scenario-tab-${nextScenario.id}`);
    nextTab?.focus();
  };

  return (
    <div className={SURFACE_FRAME}>
      <div className={TOP_GOLD_HAIRLINE} aria-hidden="true" />

      {/* App chrome bar */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#021029]/90 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Image
            src="/aika-human.webp"
            alt="Aika"
            width={40}
            height={40}
            priority
            className="h-10 w-10 shrink-0 rounded-xl border border-white/15 object-cover object-top"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-none text-white">Aika</p>
            <p className="mt-1.5 flex items-center gap-1.5 truncate text-[11px] text-slate-300">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400"
                aria-hidden="true"
              />
              <span className="truncate">
                {t('landing.hero.workspace.status', 'Online 24 jam')}
              </span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <span className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/95 p-0.5 sm:inline-flex">
            <Image
              src="/aicare_logo.png"
              alt="UGM-AICare"
              width={20}
              height={20}
              sizes="20px"
              className="h-5 w-5 object-contain"
            />
          </span>
          <span className="whitespace-nowrap rounded-lg border border-[#75BFFF]/25 bg-[#75BFFF]/10 px-2.5 py-1 text-[11px] font-medium text-[#75BFFF]">
            {t(scenario.toolTagKey, scenario.toolTagFallback)}
          </span>
        </div>
      </div>

      {/* Scenario switcher — user-controlled only, zero timers */}
      <div className="border-b border-white/[0.08] bg-[#021029]/55 px-4 py-3 sm:px-5">
        <div
          role="tablist"
          aria-label={t('landing.hero.workspace.mode_label', 'Pilih situasi kampus')}
          className="grid grid-cols-1 gap-2 sm:grid-cols-3"
        >
          {HERO_SCENARIOS.map((tabScenario, index) => {
            const isActive = tabScenario.id === scenario.id;
            return (
              <button
                key={tabScenario.id}
                id={`hero-scenario-tab-${tabScenario.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={panelId}
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveId(tabScenario.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={`min-h-11 rounded-xl px-3 py-2 text-left text-xs font-medium ${MOTION_TRANSITION} ${FOCUS_RING} ${
                  isActive
                    ? 'border border-[#FFCA40]/45 bg-[#FFCA40]/14 text-[#FFCA40]'
                    : 'border border-white/[0.08] bg-white/[0.02] text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/20 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white'
                }`}
              >
                {t(tabScenario.tabKey, tabScenario.tabFallback)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live conversation viewport */}
      <div
        id={panelId}
        role="tabpanel"
        aria-labelledby={`hero-scenario-tab-${scenario.id}`}
        className="space-y-3.5 px-4 py-5 sm:px-5"
      >
        <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-md bg-[#FFCA40] px-4 py-3 text-sm font-medium leading-relaxed text-[#000B1F]">
          {t(scenario.userKey, scenario.userFallback)}
        </div>

        <div className="max-w-[90%] rounded-2xl rounded-bl-md border border-white/10 bg-[#021029]/90 px-4 py-3 text-sm leading-relaxed text-slate-100">
          {t(scenario.replyKey, scenario.replyFallback)}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#071A42]/70 px-3.5 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#021029]/80 text-[#75BFFF]">
              <CompassGlyph className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                {t('landing.hero.workspace.next_label', 'Langkah berikutnya')}
              </p>
              <p className="mt-0.5 truncate text-xs font-medium text-white sm:text-sm">
                {t(scenario.nextStepKey, scenario.nextStepFallback)}
              </p>
            </div>
          </div>
          <ArrowScribbleGlyph className="h-4 w-4 shrink-0 text-[#FFCA40]/80" />
        </div>
      </div>

      {/* Real bottom action bar */}
      <div className="flex flex-col items-stretch justify-between gap-2.5 border-t border-white/10 bg-[#021029]/85 px-4 py-3 sm:flex-row sm:items-center sm:gap-3 sm:px-5">
        <p className="text-xs leading-snug text-slate-400">
          {t('landing.hero.workspace.footer_note', 'Chat terenkripsi · mulai dari topikmu sendiri')}
        </p>

        <Link
          href="/aika"
          className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#FFCA40]/35 bg-[#FFCA40]/15 px-3.5 py-2 text-xs font-semibold text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#000B1F] ${MOTION_TRANSITION} ${FOCUS_RING}`}
        >
          <span>{t('landing.hero.workspace.open_cta', 'Coba di halaman Aika')}</span>
          <ArrowScribbleGlyph className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
