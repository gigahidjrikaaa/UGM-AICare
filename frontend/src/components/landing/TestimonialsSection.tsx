"use client";

import { StarburstGlyph, HeartPathGlyph, ShieldWaveGlyph } from '@/components/landing/CustomGlyphs';
import { useI18n } from '@/i18n/I18nProvider';

const capabilities = [
  {
    id: 'early-detection',
    tagKey: 'landing.stories.c1.tag',
    tagFallback: 'Deteksi dini',
    color: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    titleKey: 'landing.stories.c1.title',
    titleFallback: 'Menyadari perubahan sejak dini',
    textKey: 'landing.stories.c1.text',
    textFallback:
      'Aika membaca pola dari percakapan dan check-in kamu. Saat sinyal risiko terlihat serius, konselor kampus menerima pemberitahuan lewat alur eskalasi yang ditinjau. Kamu tidak sendirian dengan itu.',
  },
  {
    id: 'everyday-tools',
    tagKey: 'landing.stories.c2.tag',
    tagFallback: 'Alat sehari-hari',
    color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    titleKey: 'landing.stories.c2.title',
    titleFallback: 'Praktik kecil yang menumpuk',
    textKey: 'landing.stories.c2.text',
    textFallback:
      'Latihan napas terpandu, jurnal dengan analisis mood, misi harian, dan tindak lanjut rencana yang kamu buat bersama Aika: langkah kecil dan konsisten, muat di sela kuliah.',
  },
  {
    id: 'privacy',
    tagKey: 'landing.stories.c3.tag',
    tagFallback: 'Privasi sejak desain',
    color: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    titleKey: 'landing.stories.c3.title',
    titleFallback: 'Datamu tetap milikmu',
    textKey: 'landing.stories.c3.text',
    textFallback:
      'Wawasan dihitung dengan differential privacy, memori AI-mu terenkripsi, dan setiap persetujuan (riset, berbagi data, pesan proaktif) bisa kamu matikan kapan saja di profil.',
  },
] as const;

export default function TestimonialsSection() {
  const { t } = useI18n();

  return (
    <section className="py-24 bg-transparent relative border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">

        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-14 gap-8">
            <div className="max-w-2xl">
                <h2 className="text-3xl lg:text-5xl font-black text-white mb-6 leading-tight">
                    {t('landing.stories.title', 'Yang Aika')} <br/>
                    <span className="text-transparent bg-clip-text bg-linear-to-r from-[#FFCA40] to-[#FFD770]">
                        {t('landing.stories.highlight', 'lakukan hari ini')}
                    </span>
                </h2>
                <p className="text-slate-400 text-lg leading-relaxed max-w-lg">
                    {t('landing.stories.subtitle', 'Penanganan keselamatan, alat coping sehari-hari, dan privasi. Rinciannya ada di tiap kartu.')}
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-slate-400 text-sm font-medium">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5">
                    <span className="w-2 h-2 rounded-full bg-green-400"></span>
                    {t('landing.stories.chip.free', 'Gratis untuk mahasiswa UGM')}
                </span>
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5">
                    {t('landing.stories.chip.counseling', 'Konseling kampus terintegrasi')}
                </span>
            </div>
        </div>

        {/* Capability Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-fr">

          {capabilities.map((capability) => (
            <div
              key={capability.id}
              className={`bg-[#021029]/60 p-8 rounded-4xl border border-white/5 hover:border-white/15 transition-colors flex flex-col ${
                capability.id === 'early-detection'
                  ? 'md:col-span-2 lg:col-span-1 border-white/10'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between mb-6">
                  <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border ${capability.color}`}>
                      <StarburstGlyph className="w-3 h-3" />
                      {t(capability.tagKey, capability.tagFallback)}
                  </span>
                  <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-slate-400">
                      {capability.id === 'everyday-tools' ? <HeartPathGlyph className="w-4 h-4" /> : <ShieldWaveGlyph className="w-4 h-4" />}
                  </div>
              </div>

              <h3 className="text-white font-bold text-lg mb-3">{t(capability.titleKey, capability.titleFallback)}</h3>
              <p className="text-slate-300 text-base leading-relaxed grow">{t(capability.textKey, capability.textFallback)}</p>
            </div>
          ))}

        </div>

      </div>
    </section>
  );
}
