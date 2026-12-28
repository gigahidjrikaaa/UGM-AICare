'use client';

import Link from 'next/link';
import { ArrowScribbleGlyph } from '@/components/landing/CustomGlyphs';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  LANDING_CONTAINER,
  SECTION_EYEBROW,
  SECTION_H2,
  SECTION_LEAD,
  SURFACE_FRAME,
  TOP_GOLD_HAIRLINE,
} from '@/components/landing/landingTokens';
import { useI18n } from '@/i18n/I18nProvider';

/**
 * Restrained editorial closing band matching AuthShell and Footer surfaces.
 * Uses the same max-w-6xl rail and rounded-xl button grammar as HeroSection.
 */
export default function FinalCTASection() {
  const { t } = useI18n();

  return (
    <section className="bg-transparent pt-8 pb-20 lg:pb-24">
      <div className={LANDING_CONTAINER}>
        <div className={SURFACE_FRAME}>
          <div className={TOP_GOLD_HAIRLINE} aria-hidden="true" />

          <div className="grid grid-cols-1 items-center gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-12">
            <div className="space-y-3 lg:col-span-7">
              <p className={SECTION_EYEBROW}>
                {t('landing.final.eyebrow', 'Akses mahasiswa UGM')}
              </p>
              <h2 className={SECTION_H2}>
                {t('landing.final.heading', 'Akses Aika gratis dengan akun Google UGM')}
              </h2>
              <p className={SECTION_LEAD}>
                {t(
                  'landing.final.subtitle',
                  'Buka chat 24 jam, catat jurnal mood, atau siapkan ringkasan opt-in untuk konselor GMC UGM kapan pun kamu butuh.',
                )}
              </p>
              <p className="pt-1 text-xs leading-relaxed text-slate-400">
                {t(
                  'landing.final.disclaimer',
                  'Darurat medis atau krisis: hubungi 112, SEJIWA 119 tekan 8, atau Crisis Centre UGM 0851-0111-0800.',
                )}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:flex-col lg:justify-end xl:flex-row">
              <Link href="/aika" className={BTN_PRIMARY}>
                <span>{t('landing.final.cta_primary', 'Buka chat Aika')}</span>
                <ArrowScribbleGlyph className="h-4 w-4" />
              </Link>
              <Link href="/resources" className={BTN_SECONDARY}>
                {t('landing.final.cta_secondary', 'Lihat kontak UGM')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
