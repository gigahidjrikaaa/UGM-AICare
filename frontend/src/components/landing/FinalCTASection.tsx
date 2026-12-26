"use client";

import Link from 'next/link';
import { ArrowScribbleGlyph, HeartPathGlyph } from '@/components/landing/CustomGlyphs';
import { FOCUS_RING } from '@/components/ui/a11y';
import { useI18n } from '@/i18n/I18nProvider';

export default function FinalCTASection() {
  const { t } = useI18n();

  return (
    <section className="py-28 bg-transparent relative">
      <div className="max-w-4xl mx-auto px-6 relative z-10 text-center">

        <div className="mb-12">
             {/* Visual */}
             <div className="w-24 h-24 mx-auto mb-8 relative flex items-center justify-center rounded-full border border-[#FFCA40]/25 bg-[#FFCA40]/10">
                <HeartPathGlyph className="w-12 h-12 text-[#FFCA40]" />
             </div>

             <h2 className="text-4xl lg:text-6xl font-bold text-white tracking-tight mb-8">
               {t('landing.final.title_line1', 'Kamu tidak sendirian.')}
               <br />
               <span className="text-[#FFCA40]">{t('landing.final.title_line2', 'Mulai dari satu pesan.')}</span>
             </h2>
             <p className="text-slate-400 text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
               {t('landing.final.subtitle', 'Kalau kehidupan mahasiswa akhir-akhir ini terasa membebani, Aika bisa membantu kamu melambat, refleksi, dan memilih langkah berikutnya. Saat kamu ingin dukungan profesional, Aika dapat mengarahkanmu ke sumber daya kampus.')}
             </p>

             <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/aika" className={`group relative px-8 py-4 bg-white text-[#000B1F] rounded-full font-bold text-lg flex items-center justify-center hover:bg-slate-200 transition-colors w-full sm:w-auto ${FOCUS_RING}`}>
                   {t('landing.final.cta', 'Mulai percakapan')}
                   <ArrowScribbleGlyph className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link href="/resources" className={`px-8 py-4 bg-[#000B1F]/70 border border-white/20 text-white rounded-full font-bold text-lg hover:bg-white/5 transition-colors w-full sm:w-auto ${FOCUS_RING}`}>
                   {t('landing.final.cta_secondary', 'Lihat sumber daya')}
                </Link>
             </div>
        </div>

        <div className="pt-16 border-t border-white/5 grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
                { key: 'landing.final.trust.anytime', fallback: 'Tersedia kapan saja' },
                { key: 'landing.final.trust.free', fallback: 'Gratis untuk mahasiswa yang memenuhi syarat' },
                { key: 'landing.final.trust.privacy', fallback: 'Mengutamakan privasi' },
                { key: 'landing.final.trust.ugm', fallback: 'Jalur terkait UGM' },
            ].map((item, idx) => (
                <div key={idx} className="text-slate-400 text-sm">
                    {t(item.key, item.fallback)}
                </div>
            ))}
        </div>

      </div>
    </section>
  );
}
