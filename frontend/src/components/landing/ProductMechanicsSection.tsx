'use client';

import { useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import {
  ArrowScribbleGlyph,
  BridgeGlyph,
  CheckGlyph,
  CompassGlyph,
  NotebookGlyph,
} from '@/components/landing/CustomGlyphs';
import {
  GROUNDING_STEPS,
  PRODUCT_MODULES,
  WEEKLY_MOOD_BARS,
  type MoodBarDatum,
  type ProductModuleItem,
} from '@/components/landing/landingData';
import {
  LANDING_CONTAINER,
  MOTION_TRANSITION,
  SECTION_EYEBROW,
  SECTION_H2,
  SECTION_LEAD,
  SURFACE_FRAME,
  SURFACE_WELL,
  TOP_GOLD_HAIRLINE,
} from '@/components/landing/landingTokens';
import { FOCUS_RING } from '@/components/ui/a11y';
import { useI18n } from '@/i18n/I18nProvider';

function ModuleGlyph({ id, className }: { id: ProductModuleItem['id']; className?: string }) {
  if (id === 'grounding') return <CompassGlyph className={className} />;
  if (id === 'journal') return <NotebookGlyph className={className} />;
  return <BridgeGlyph className={className} />;
}

const MOOD_BAR_COLOR: Record<MoodBarDatum['tone'], string> = {
  steady: 'bg-[#75BFFF]',
  strained: 'bg-slate-400/75',
  rested: 'bg-[#FFCA40]',
};

const REFERRAL_TOGGLES = [
  { key: 'landing.tools.t3.toggle1_label', fallback: 'Bagikan ringkasan topik utama (stres akademik & tidur)' },
  { key: 'landing.tools.t3.toggle2_label', fallback: 'Sertakan catatan tren mood 7 hari terakhir' },
] as const;

export default function ProductMechanicsSection() {
  const { t } = useI18n();
  const [activeId, setActiveId] = useState<ProductModuleItem['id']>('grounding');
  const [checkedSteps, setCheckedSteps] = useState<boolean[]>([true, false, false]);
  const [consents, setConsents] = useState<[boolean, boolean]>([true, false]);

  const panelId = 'product-mechanics-panel';
  const completedCount = checkedSteps.filter(Boolean).length;
  const linkClass = `inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFD770] ${MOTION_TRANSITION} ${FOCUS_RING}`;

  const toggleStep = (index: number) =>
    setCheckedSteps((prev) => prev.map((v, idx) => (idx === index ? !v : v)));

  const toggleConsent = (index: 0 | 1) =>
    setConsents((prev) => (index === 0 ? [!prev[0], prev[1]] : [prev[0], !prev[1]]));

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const keyMap: Record<string, number> = {
      ArrowDown: (index + 1) % PRODUCT_MODULES.length,
      ArrowRight: (index + 1) % PRODUCT_MODULES.length,
      ArrowUp: (index - 1 + PRODUCT_MODULES.length) % PRODUCT_MODULES.length,
      ArrowLeft: (index - 1 + PRODUCT_MODULES.length) % PRODUCT_MODULES.length,
      Home: 0,
      End: PRODUCT_MODULES.length - 1,
    };
    const nextIndex = keyMap[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    const nextModule = PRODUCT_MODULES[nextIndex];
    setActiveId(nextModule.id);
    document.getElementById(`product-module-tab-${nextModule.id}`)?.focus();
  };

  return (
    <section id="ruang-kerja" className="scroll-mt-20 border-t border-white/[0.08] bg-transparent py-20 lg:py-24">
      <div className={LANDING_CONTAINER}>
        <div className="mb-10 max-w-2xl space-y-3 lg:mb-12">
          <p className={SECTION_EYEBROW}>{t('landing.tools.eyebrow', 'Fitur UGM-AICare')}</p>
          <h2 className={SECTION_H2}>{t('landing.tools.heading', 'Tiga fitur di dalam UGM-AICare')}</h2>
          <p className={SECTION_LEAD}>
            {t(
              'landing.tools.subtitle',
              'Semua percakapan, jurnal mood, dan catatan persiapan konseling GMC tersimpan dalam satu akun mahasiswa UGM.',
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          <div
            role="tablist"
            aria-label={t('landing.tools.tablist_label', 'Modul UGM-AICare')}
            className="divide-y divide-white/10 border-y border-white/10 lg:col-span-5"
          >
            {PRODUCT_MODULES.map((item, index) => {
              const isActive = item.id === activeId;
              return (
                <button
                  key={item.id}
                  id={`product-module-tab-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={panelId}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => setActiveId(item.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={`-ml-px flex w-full items-start gap-3.5 border-l-2 py-5 pl-4 pr-2 text-left ${MOTION_TRANSITION} ${FOCUS_RING} ${
                    isActive
                      ? 'border-[#FFCA40] bg-white/[0.02]'
                      : 'border-transparent [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.015]'
                  }`}
                >
                  <span
                    className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                      isActive ? 'border-[#FFCA40]/40 bg-[#FFCA40]/12 text-[#FFCA40]' : 'border-white/10 bg-white/[0.03] text-slate-400'
                    }`}
                  >
                    <ModuleGlyph id={item.id} className="h-4 w-4" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="flex items-baseline gap-2.5">
                      <span className={`font-mono text-xs tabular-nums ${isActive ? 'text-[#FFCA40]' : 'text-slate-500'}`}>
                        {item.index}
                      </span>
                      <span className={`text-sm font-semibold leading-snug sm:text-base ${isActive ? 'text-white' : 'text-slate-200'}`}>
                        {t(item.titleKey, item.titleFallback)}
                      </span>
                    </span>
                    <span className="block text-sm leading-relaxed text-slate-400">{t(item.descKey, item.descFallback)}</span>
                    <span className="block pt-0.5 text-xs text-slate-400/80">{t(item.metaKey, item.metaFallback)}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div id={panelId} role="tabpanel" aria-labelledby={`product-module-tab-${activeId}`} className={`${SURFACE_FRAME} lg:col-span-7`}>
            <div className={TOP_GOLD_HAIRLINE} aria-hidden="true" />

            {activeId === 'grounding' && (
              <div className="space-y-5 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <p className="text-sm font-semibold text-white">{t('landing.tools.t1.panel_title', 'Latihan grounding · 4-7-8')}</p>
                  <span className="rounded-lg border border-[#75BFFF]/25 bg-[#75BFFF]/10 px-2.5 py-1 text-[11px] font-medium text-[#75BFFF]">
                    {t('landing.tools.t1.panel_badge', 'Interaktif')}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {GROUNDING_STEPS.map((step, index) => {
                    const checked = checkedSteps[index] ?? false;
                    return (
                      <button
                        key={step.key}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleStep(index)}
                        className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm ${MOTION_TRANSITION} ${FOCUS_RING} ${
                          checked ? 'border-[#FFCA40]/40 bg-[#FFCA40]/10 text-white' : 'border-white/[0.08] bg-[#021029]/75 text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/20'
                        }`}
                      >
                        <span aria-hidden="true" className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${checked ? 'border-[#FFCA40] bg-[#FFCA40] text-[#000B1F]' : 'border-white/25 bg-transparent text-transparent'}`}>
                          <CheckGlyph className="h-3.5 w-3.5" />
                        </span>
                        <span className="font-mono text-xs tabular-nums text-slate-400">0{index + 1}</span>
                        <span className="flex-1 leading-snug">{t(step.key, step.fallback)}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <p className="text-xs text-slate-400">
                    <span className="font-mono font-semibold tabular-nums text-white">{completedCount}/3</span>{' '}
                    {t('landing.tools.t1.progress_suffix', 'langkah ditandai · tanpa timer paksa')}
                  </p>
                  <Link href="/aika" className={linkClass}>
                    <span>{t('landing.tools.t1.cta', 'Buka chat Aika')}</span>
                    <ArrowScribbleGlyph className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}

            {activeId === 'journal' && (
              <div className="space-y-5 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <p className="text-sm font-semibold text-white">{t('landing.tools.t2.panel_title', 'Log mood mingguan')}</p>
                  <span className="rounded-lg border border-[#75BFFF]/25 bg-[#75BFFF]/10 px-2.5 py-1 text-[11px] font-medium text-[#75BFFF]">
                    {t('landing.tools.t2.panel_badge', 'Terenkripsi')}
                  </span>
                </div>
                <div className={`${SURFACE_WELL} p-4`}>
                  <div className="flex h-32 items-end justify-between gap-2 sm:gap-3">
                    {WEEKLY_MOOD_BARS.map((bar) => (
                      <div key={bar.day} className="flex flex-1 flex-col items-center gap-2">
                        <div className="flex h-24 w-full items-end justify-center">
                          <div className={`w-full max-w-8 rounded-t-md ${MOOD_BAR_COLOR[bar.tone]}`} style={{ height: `${bar.heightPct}%` }} aria-hidden="true" />
                        </div>
                        <span className="font-mono text-[11px] text-slate-400">{bar.day}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className={`${SURFACE_WELL} space-y-3 p-4`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-xs text-slate-400">{t('landing.tools.t2.entry_time', 'Rabu, 22.15 WIB')}</p>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-300">{t('landing.tools.t2.tag1', 'Skripsi')}</span>
                      <span className="rounded-md border border-[#FFCA40]/25 bg-[#FFCA40]/10 px-2 py-0.5 text-[11px] text-[#FFCA40]">{t('landing.tools.t2.tag2', 'Tidur')}</span>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-200">
                    {t('landing.tools.t2.entry_text', 'Asistensi lab selesai agak malam dan kepala terasa penuh. Jalan kaki 15 menit melewati GSP membantu badan lebih rileks sebelum tidur.')}
                  </p>
                </div>
                <div className="flex justify-end border-t border-white/10 pt-4">
                  <Link href="/journaling" className={linkClass}>
                    <span>{t('landing.tools.t2.cta', 'Buka jurnal')}</span>
                    <ArrowScribbleGlyph className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}

            {activeId === 'referral' && (
              <div className="space-y-5 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <p className="text-sm font-semibold text-white">{t('landing.tools.t3.panel_title', 'Persetujuan rujukan GMC UGM')}</p>
                  <span className="rounded-lg border border-[#FFCA40]/30 bg-[#FFCA40]/12 px-2.5 py-1 text-[11px] font-medium text-[#FFCA40]">
                    {t('landing.tools.t3.panel_badge', 'Opt-in')}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {REFERRAL_TOGGLES.map((row, idx) => {
                    const toggleIndex = idx as 0 | 1;
                    const enabled = consents[toggleIndex];
                    return (
                      <button
                        key={row.key}
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        onClick={() => toggleConsent(toggleIndex)}
                        className={`flex min-h-12 w-full items-center justify-between gap-4 rounded-xl border px-3.5 py-3 text-left ${MOTION_TRANSITION} ${FOCUS_RING} ${
                          enabled ? 'border-[#FFCA40]/35 bg-[#FFCA40]/10' : 'border-white/[0.08] bg-[#021029]/75 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/20'
                        }`}
                      >
                        <span className="text-sm leading-snug text-slate-100">{t(row.key, row.fallback)}</span>
                        <span aria-hidden="true" className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 ${MOTION_TRANSITION} ${enabled ? 'border-[#FFCA40] bg-[#FFCA40]' : 'border-white/20 bg-white/10'}`}>
                          <span className={`h-4 w-4 rounded-full transition-transform duration-150 motion-reduce:transition-none ${enabled ? 'translate-x-5 bg-[#000B1F]' : 'translate-x-0 bg-slate-300'}`} />
                        </span>
                      </button>
                    );
                  })}
                  <div className={`${SURFACE_WELL} flex items-center justify-between gap-3 px-3.5 py-3`}>
                    <span className="text-sm text-slate-300">{t('landing.tools.t3.locked_label', 'Riwayat percakapan mentah')}</span>
                    <span className="shrink-0 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-400">
                      {t('landing.tools.t3.locked_state', 'Tidak pernah dibagikan otomatis')}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <p className="text-xs text-slate-400">{t('landing.tools.t3.destination', 'Tujuan: Gadjah Mada Medical Center (SEKIP Blok L3)')}</p>
                  <Link href="/resources" className={linkClass}>
                    <span>{t('landing.tools.t3.cta', 'Lihat kontak UGM')}</span>
                    <ArrowScribbleGlyph className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
