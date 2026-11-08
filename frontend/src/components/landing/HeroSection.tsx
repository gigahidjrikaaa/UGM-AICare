"use client";

import Image from 'next/image';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import type { Variants } from 'framer-motion';
import { ArrowScribbleGlyph } from '@/components/landing/CustomGlyphs';
import { FiSend } from '@/icons';
import ParticleBackground from '@/components/ui/ParticleBackground';
import { useI18n } from '@/i18n/I18nProvider';

// The page's one orchestrated entrance — everything below the fold renders static.
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.15
    }
  }
};

const itemVariants: Variants = {
  hidden: { y: 16, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { duration: 0.45, ease: "easeOut" }
  }
};

export default function HeroSection() {
  const shouldReduceMotion = useReducedMotion();
  const { t } = useI18n();

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden bg-transparent">
      {/* Particle layer — the one ambient background, hero only */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <ParticleBackground
          count={shouldReduceMotion ? 0 : 40}
          colors={["#FFCA40", "#6A98F0", "#ffffff"]}
          minSize={2}
          maxSize={8}
          speed={1}
        />
      </div>

      {/* Main content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 z-10 w-full pt-24 pb-16 lg:pt-28 lg:pb-24">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center"
        >
          {/* Left: headline, CTA, trust signals */}
          <div className="text-center lg:text-left space-y-8 max-w-2xl mx-auto lg:mx-0">
            <div className="space-y-4">
              <motion.h1
                variants={itemVariants}
                className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.15] tracking-tight"
              >
                {t('landing.hero.title_line1', 'Saat kampus terasa berat,')}
                <br />
                <span className="text-[#FFCA40]">
                  {t('landing.hero.title_highlight', 'bicara dengan Aika.')}
                </span>
              </motion.h1>

              <motion.p
                variants={itemVariants}
                className="text-lg text-slate-300 leading-relaxed max-w-lg mx-auto lg:mx-0"
              >
                {t(
                  'landing.hero.description',
                  'Aika membantu kamu melambat, merapikan apa yang terjadi, dan memilih langkah berikutnya. Saat kamu ingin dukungan profesional, Aika bisa membantumu terhubung dengan layanan UGM.'
                )}
              </motion.p>
            </div>

            <motion.div
              variants={itemVariants}
              className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start pt-2"
            >
              <Link href="/aika" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto px-8 py-4 bg-[#FFCA40] text-[#000B1F] rounded-xl font-bold text-lg shadow-[0_0_20px_rgba(255,202,64,0.3)] hover:bg-[#FFD770] transition-colors flex items-center justify-center gap-2">
                  {t('landing.hero.cta_primary', 'Mulai percakapan')}
                  <ArrowScribbleGlyph className="w-5 h-5" />
                </button>
              </Link>

              <Link href="/about" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto px-8 py-4 bg-transparent border border-white/20 text-white rounded-xl font-semibold text-lg hover:bg-white/5 hover:border-white/30 transition-colors">
                  {t('landing.hero.cta_secondary', 'Pelajari cara kerjanya')}
                </button>
              </Link>
            </motion.div>

            <motion.div
              variants={itemVariants}
              className="pt-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-2 sm:gap-4 text-sm text-slate-400"
            >
              <span>{t('landing.hero.trust.anytime', 'Tersedia kapan saja')}</span>
              <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
              <span>{t('landing.hero.trust.privacy', 'Mengutamakan privasi')}</span>
              <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
              <span>{t('landing.hero.trust.ugm', 'Terhubung ke layanan dukungan UGM')}</span>
            </motion.div>
          </div>

          {/* Right: product illustration — an example conversation with Aika */}
          <motion.div variants={itemVariants} className="hidden lg:block">
            <div className="max-w-md mx-auto rounded-3xl border border-white/10 bg-[#021029]/80 overflow-hidden shadow-2xl">
              {/* Chat header */}
              <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10">
                <div className="relative w-9 h-9 rounded-full overflow-hidden border border-white/20">
                  <Image src="/aika-avatar.png" alt="Aika" fill className="object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white leading-none">Aika</p>
                  <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                    {t('landing.hero.preview.status', 'Siap ngobrol')}
                  </p>
                </div>
              </div>

              {/* Example messages */}
              <div className="px-5 py-6 space-y-4">
                <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-white/10 px-4 py-3 text-sm text-slate-200 leading-relaxed">
                  {t('landing.hero.preview.msg1', 'Hai, aku Aika. Mau cerita apa yang belakangan ini ada di pikiranmu?')}
                </div>
                <div className="max-w-[85%] ml-auto rounded-2xl rounded-br-md bg-[#FFCA40]/90 px-4 py-3 text-sm text-[#001D58] font-medium leading-relaxed">
                  {t('landing.hero.preview.user_msg', 'Akhir-akhir ini aku kewalahan dengan skripsi...')}
                </div>
                <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-white/10 px-4 py-3 text-sm text-slate-200 leading-relaxed">
                  {t('landing.hero.preview.msg2', 'Terdengar melelahkan. Sebelum kita mencari solusi, boleh kita beri nama dulu hal yang paling membebani kamu sekarang?')}
                </div>
              </div>

              {/* Input — illustrative, rendered as a static bar on purpose */}
              <div className="px-5 pb-5">
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                  <span className="flex-1 text-sm text-slate-500">
                    {t('landing.hero.preview.input_placeholder', 'Tulis pesan kamu...')}
                  </span>
                  <FiSend className="w-4 h-4 text-[#FFCA40]" aria-hidden="true" />
                </div>
              </div>
            </div>
            <p className="text-center text-xs text-slate-500 mt-4">
              {t('landing.hero.preview.caption', 'Ilustrasi percakapan dengan Aika')}
            </p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
