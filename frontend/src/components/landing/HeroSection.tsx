'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { ArrowScribbleGlyph } from '@/components/landing/CustomGlyphs';
import HeroAikaWorkspace from '@/components/landing/HeroAikaWorkspace';
import HeroBackdrop from '@/components/landing/HeroBackdrop';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  LANDING_CONTAINER,
} from '@/components/landing/landingTokens';
import { useI18n } from '@/i18n/I18nProvider';

// Single entrance sequence; below-the-fold sections render without scroll animations.
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
    },
  },
};

const itemVariants: Variants = {
  hidden: { y: 10, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { duration: 0.35, ease: [0.23, 1, 0.32, 1] },
  },
};

export default function HeroSection() {
  const shouldReduceMotion = useReducedMotion();
  const { t } = useI18n();

  return (
    <section className="relative flex min-h-screen items-center overflow-x-clip bg-transparent">
      <HeroBackdrop />

      <div className={`${LANDING_CONTAINER} relative z-10 pt-24 pb-14 lg:pt-28 lg:pb-16`}>
        <motion.div
          variants={containerVariants}
          initial={shouldReduceMotion ? false : 'hidden'}
          animate="visible"
          className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12"
        >
          {/* Left column: clear positioning, primary actions, institutional attribution */}
          <div className="space-y-6 text-left lg:col-span-5">
            <motion.h1
              variants={itemVariants}
              className="text-balance text-[2.15rem] font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[3.1rem]"
            >
              {t('landing.hero.title_line1', 'Pendamping kesehatan mental AI')}
              <br />
              <span className="text-[#FFCA40]">
                {t('landing.hero.title_highlight', 'untuk mahasiswa UGM')}
              </span>
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="max-w-lg text-base leading-relaxed text-slate-300 sm:text-[17px]"
            >
              {t(
                'landing.hero.description',
                'Ngobrol 24 jam dengan Aika, catat jurnal mood, dan kirim ringkasan opt-in ke konselor GMC UGM. Gratis dengan akun Google UGM.',
              )}
            </motion.p>

            <motion.div
              variants={itemVariants}
              className="flex flex-col items-stretch gap-3 pt-1 sm:flex-row sm:items-center"
            >
              <Link href="/aika" className={BTN_PRIMARY}>
                <span>{t('landing.hero.cta_primary', 'Buka chat Aika')}</span>
                <ArrowScribbleGlyph className="h-4 w-4" />
              </Link>

              <Link href="/resources" className={BTN_SECONDARY}>
                {t('landing.hero.cta_secondary', 'Lihat kontak UGM')}
              </Link>
            </motion.div>

            {/* Quiet institutional attribution lockup */}
            <motion.div
              variants={itemVariants}
              className="mt-2 space-y-2.5 border-t border-white/10 pt-5 text-xs text-slate-400"
            >
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{t('landing.campus.label', 'Dikembangkan di')}</span>
                <span aria-hidden="true">·</span>
                <time dateTime="2026-12-28">
                  {t('landing.campus.updated', 'Diperbarui Des 2026')}
                </time>
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
                <span className="inline-flex items-center gap-2 text-slate-200">
                  <Image
                    src="/UGM_Lambang.png"
                    alt="UGM"
                    width={22}
                    height={22}
                    sizes="22px"
                    className="h-5 w-5 shrink-0 object-contain"
                  />
                  <span className="font-medium whitespace-nowrap">
                    {t('landing.campus.org_ugm', 'Universitas Gadjah Mada')}
                  </span>
                </span>

                <span className="hidden h-4 w-px bg-white/15 sm:inline-block" aria-hidden="true" />

                <span className="inline-flex items-center gap-2 text-slate-200">
                  <span className="inline-flex h-5 shrink-0 items-center rounded-md bg-white/95 px-1.5 py-0.5">
                    <Image
                      src="/DTETI_Logo.png"
                      alt="DTETI UGM"
                      width={32}
                      height={16}
                      sizes="32px"
                      className="h-3.5 w-auto object-contain"
                    />
                  </span>
                  <span className="font-medium whitespace-nowrap">
                    {t('landing.campus.org_dteti', 'DTETI FT UGM')}
                  </span>
                </span>
              </div>
            </motion.div>
          </div>

          {/* Right column: live interactive workspace, always visible on mobile and desktop */}
          <motion.div variants={itemVariants} className="lg:col-span-7">
            <HeroAikaWorkspace />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
