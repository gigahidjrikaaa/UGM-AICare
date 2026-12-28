"use client";

import Link from 'next/link';
import { Disclosure } from '@headlessui/react';
import { useReducedMotion } from 'framer-motion';
import { CaretGlyph } from '@/components/landing/CustomGlyphs';
import { LANDING_FAQS } from '@/components/landing/landingData';
import {
  LANDING_CONTAINER,
  MOTION_TRANSITION,
  SECTION_EYEBROW,
  SECTION_H2,
  SECTION_LEAD,
} from '@/components/landing/landingTokens';
import { FOCUS_RING } from '@/components/ui/a11y';
import { useI18n } from '@/i18n/I18nProvider';

/**
 * Editorial FAQ section with a sticky asymmetric header column
 * and a hairline-divided accordion powered by Headless UI Disclosure.
 */
export default function FAQSection() {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      id="faq"
      className="scroll-mt-20 border-t border-white/[0.08] py-20 lg:py-24 bg-transparent"
    >
      <div className={LANDING_CONTAINER}>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
          {/* Left Sticky Header Column */}
          <div className="space-y-4 lg:col-span-4 lg:sticky lg:top-28 lg:self-start">
            <p className={SECTION_EYEBROW}>{t('landing.faq.eyebrow', 'FAQ')}</p>
            <h2 className={SECTION_H2}>{t('landing.faq.heading', 'Pertanyaan seputar UGM-AICare')}</h2>
            <p className={SECTION_LEAD}>
              {t('landing.faq.subtitle', 'Aturan akses, penanganan kondisi darurat, dan pengelolaan data percakapan di UGM.')}
            </p>
            <div className="flex flex-col items-start gap-1 pt-2">
              <Link
                href="/about/privacy"
                className={`inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-slate-200 underline decoration-white/30 underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:decoration-[#FFCA40]/60 ${MOTION_TRANSITION} ${FOCUS_RING}`}
              >
                {t('landing.faq.privacy_link', 'Baca rincian privasi & data')}
              </Link>
              <Link
                href="/resources"
                className={`inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-slate-200 underline decoration-white/30 underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:decoration-[#FFCA40]/60 ${MOTION_TRANSITION} ${FOCUS_RING}`}
              >
                {t('landing.faq.resources_link', 'Lihat kontak UGM')}
              </Link>
            </div>
          </div>

          {/* Right Hairline Accordion Column */}
          <div className="lg:col-span-8">
            <div className="divide-y divide-white/10 border-y border-white/10">
              {LANDING_FAQS.map((faq) => (
                <Disclosure key={faq.id}>
                  {({ open }) => (
                    <div>
                      <Disclosure.Button
                        className={`group flex min-h-12 w-full items-start justify-between gap-4 py-5 text-left sm:py-6 ${MOTION_TRANSITION} ${FOCUS_RING}`}
                      >
                        <span className="flex min-w-0 items-baseline gap-4">
                          <span className="shrink-0 font-mono text-xs tabular-nums text-slate-500">
                            {faq.id}
                          </span>
                          <span className={`text-base font-semibold leading-snug sm:text-lg ${open ? 'text-white' : 'text-slate-200 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-white'}`}>
                            {t(faq.qKey, faq.qFallback)}
                          </span>
                        </span>
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
                            open
                              ? 'border-[#FFCA40]/50 bg-[#FFCA40]/15 text-[#FFCA40]'
                              : 'border-white/15 text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:group-hover:border-white/30 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-white'
                          } ${MOTION_TRANSITION}`}
                        >
                          <CaretGlyph
                            className={`h-4 w-4 ${shouldReduceMotion ? '' : 'transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none'} ${open ? 'rotate-180' : ''}`}
                          />
                        </span>
                      </Disclosure.Button>

                      <div
                        className={`grid ${shouldReduceMotion ? '' : 'transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none'} ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                        aria-hidden={!open}
                      >
                        <Disclosure.Panel static className="overflow-hidden">
                          <p className="pb-6 pl-8 pr-6 text-sm leading-relaxed text-slate-300 sm:pl-9 sm:text-base">
                            {t(faq.aKey, faq.aFallback)}
                          </p>
                        </Disclosure.Panel>
                      </div>
                    </div>
                  )}
                </Disclosure>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
