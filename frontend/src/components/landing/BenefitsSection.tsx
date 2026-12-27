"use client";

import { CompassGlyph, BridgeGlyph, ShieldWaveGlyph } from '@/components/landing/CustomGlyphs';
import { useI18n } from '@/i18n/I18nProvider';

const features = [
  {
    titleKey: 'landing.benefits.card1.title',
    titleFallback: 'Dukungan yang mengutamakan keselamatan',
    descKey: 'landing.benefits.card1.desc',
    descFallback: 'Jika pesanmu mengindikasikan kamu mungkin berada dalam bahaya, Aika memprioritaskan keselamatan: menampilkan sumber daya krisis dan mendorongmu untuk menghubungi orang sungguhan.',
    icon: ShieldWaveGlyph,
    span: "md:col-span-4 lg:col-span-4"
  },
  {
    titleKey: 'landing.benefits.card2.title',
    titleFallback: 'Langkah kecil, sesuai kebutuhanmu',
    descKey: 'landing.benefits.card2.desc',
    descFallback: 'Kamu bisa minta teknik coping yang praktis dan rencana yang benar-benar bisa dicoba hari ini, bukan daftar saran yang terlalu umum.',
    icon: CompassGlyph,
    span: "md:col-span-4 lg:col-span-4"
  },
  {
    titleKey: 'landing.benefits.card3.title',
    titleFallback: 'Jembatan ke dukungan kampus',
    descKey: 'landing.benefits.card3.desc',
    descFallback: 'Saat kamu ingin bicara dengan profesional, Aika bisa mengarahkanmu ke layanan UGM dan membantu menyiapkan apa yang ingin kamu sampaikan.',
    icon: BridgeGlyph,
    span: "md:col-span-4 lg:col-span-4"
  }
];

export default function BenefitsSection() {
  const { t } = useI18n();

  return (
    <section className="py-24 bg-transparent relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <h2 className="text-3xl lg:text-5xl font-bold text-white mb-6 text-balance">
            {t('landing.benefits.title_line1', 'Bukan ceramah.')}{' '}
            {t('landing.benefits.title_line2', 'Tempat untuk memulai.')}
          </h2>
          <p className="text-slate-400 text-lg leading-relaxed">
            {t('landing.benefits.subtitle', 'Dirancang untuk mahasiswa UGM: dukungan praktis sekarang, dan jalur yang jelas ke bantuan profesional saat kamu menginginkannya.')}
          </p>
        </div>

        {/* Content grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">

          {/* Main feature */}
          <div className="md:col-span-8 lg:col-span-8 bg-[#021029]/70 rounded-3xl p-8 border border-white/10 relative overflow-hidden">
            <div className="relative z-10">
              <div className="w-12 h-12 rounded-xl bg-[#000B1F] flex items-center justify-center mb-6 border border-white/10">
                <CompassGlyph className="w-6 h-6 text-[#FFCA40]" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-4">
                {t('landing.benefits.main.title', 'Alat coping untuk yang kamu rasakan')}
              </h3>
              <p className="text-slate-400 mb-8 max-w-lg">
                {t('landing.benefits.main.desc', 'Aika menyarankan langkah konkret yang bisa langsung dicoba: napas terpandu, grounding, dan cara mengubah cara pandang.')}
              </p>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: 'landing.benefits.tag.anxiety', fallback: 'Manajemen Kecemasan' },
                  { key: 'landing.benefits.tag.academic', fallback: 'Stres Akademik' },
                  { key: 'landing.benefits.tag.sleep', fallback: 'Higiene Tidur' },
                  { key: 'landing.benefits.tag.social', fallback: 'Koneksi Sosial' },
                ].map((tag) => (
                  <div key={tag.key} className="flex items-center gap-2 text-sm text-slate-300 bg-[#000B1F]/50 p-3 rounded-lg border border-white/5">
                    {t(tag.key, tag.fallback)}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Side panel */}
          <div className="md:col-span-4 lg:col-span-4 bg-[#04112E]/85 text-white rounded-3xl border border-[#FFCA40]/35 relative overflow-hidden p-8 flex flex-col justify-center min-h-[260px]">
            <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#FFCA40]/12 blur-3xl" />
            <div className="w-12 h-12 rounded-xl border border-[#FFCA40]/30 bg-[#FFCA40]/10 flex items-center justify-center mb-6 relative z-10">
              <CompassGlyph className="w-6 h-6 text-[#FFCA40]" />
            </div>
            <h3 className="text-xl font-bold mb-2 relative z-10 text-white">{t('landing.benefits.side.title', 'Tersedia kapan saja')}</h3>
            <p className="text-sm text-slate-300 leading-relaxed relative z-10">{t('landing.benefits.side.desc', 'Dukungan yang muat di sela kuliah, sesuai jadwalmu.')}</p>
          </div>

          {/* Bottom row */}
          {features.map((feature) => (
            <div
              key={feature.titleKey}
              className={`${feature.span} bg-[#021029]/70 rounded-3xl p-6 border border-white/10 hover:border-white/20 transition-colors`}
            >
              <feature.icon className="w-8 h-8 text-[#4ADE80] mb-4" />
              <h4 className="text-lg font-bold text-white mb-2">{t(feature.titleKey, feature.titleFallback)}</h4>
              <p className="text-sm text-slate-400 leading-relaxed">{t(feature.descKey, feature.descFallback)}</p>
            </div>
          ))}

        </div>
      </div>
    </section>
  );
}
