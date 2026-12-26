"use client";

import { useI18n } from '@/i18n/I18nProvider';
import { ArrowScribbleGlyph, CompassGlyph, StarburstGlyph } from '@/components/landing/CustomGlyphs';
import { FiAlertTriangle } from 'react-icons/fi';

export default function HowItWorksSection() {
  const { t } = useI18n();

  return (
    <section className="py-24 bg-transparent relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="mb-16 text-center">
           <h2 className="text-3xl lg:text-5xl font-bold text-white mb-6 leading-tight">
             {t('landing.how.title_line1', 'Sederhana.')}{' '}
             <span className="text-[#FFCA40]">{t('landing.how.title_line2', 'Tiga langkah.')}</span>
           </h2>
           <p className="text-slate-400 text-lg max-w-2xl mx-auto">
             {t('landing.how.subtitle', 'Mulai kecil. Kamu bisa berhenti kapan saja, atau lanjut kalau ingin.')}
           </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 items-start">

            {/* Left: generic chatbot vs Aika */}
            <div className="space-y-8">
               <div className="p-6 rounded-3xl border border-white/5 bg-white/5">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">
                    {t('landing.how.compare.generic_label', 'Chatbot biasa')}
                  </h3>
                  <div className="space-y-3">
                     <div className="bg-white/5 p-3 rounded-lg text-sm text-slate-400">
                       {t('landing.how.compare.user_msg', '"Aku sedang sedih."')}
                     </div>
                     <div className="bg-[#000B1F]/70 p-3 rounded-lg text-sm text-slate-500">
                       {t('landing.how.compare.generic_reply1', '"Aku turut mendengarnya." (simpati umum)')}
                     </div>
                     <div className="bg-[#000B1F]/70 p-3 rounded-lg text-sm text-slate-500">
                       {t('landing.how.compare.generic_reply2', '"Mau bahas apa hari ini?" (loop pasif)')}
                     </div>
                  </div>
               </div>

               <div className="p-8 rounded-3xl border border-[#FFCA40]/30 bg-[#021029]/70">
                  <h3 className="text-sm font-bold text-[#FFCA40] uppercase tracking-widest mb-6 flex items-center gap-2">
                     <StarburstGlyph className="w-4 h-4" />
                     {t('landing.how.compare.aika_label', 'Yang Aika lakukan')}
                  </h3>

                  {/* Flow */}
                  <div className="relative space-y-6">
                     <div className="absolute left-4 top-4 bottom-4 w-0.5 bg-gradient-to-b from-[#FFCA40]/50 to-transparent" />

                     {[{
                        titleKey: 'landing.how.flow.s1.title',
                        titleFallback: '1. Menyadari distres',
                        descKey: 'landing.how.flow.s1.desc',
                        descFallback: 'Membaca apa yang kamu tulis dan menilai seberapa mendesak kondisinya.',
                        icon: StarburstGlyph
                     }, {
                        titleKey: 'landing.how.flow.s2.title',
                        titleFallback: '2. Menawarkan langkah grounding',
                        descKey: 'landing.how.flow.s2.desc',
                        descFallback: 'Menyarankan latihan coping seperti napas kotak yang bisa langsung dicoba.',
                        icon: CompassGlyph
                     }, {
                        titleKey: 'landing.how.flow.s3.title',
                        titleFallback: '3. Bisa meneruskan ke konselor',
                        descKey: 'landing.how.flow.s3.desc',
                        descFallback: 'Menyiapkan ringkasan sesi untuk konselor UGM, dan hanya dengan izinmu.',
                        icon: ArrowScribbleGlyph
                     }].map((step) => (
                        <div key={step.titleKey} className="relative flex gap-4">
                           <div className="w-8 h-8 rounded-full bg-[#000B1F] border border-[#FFCA40] flex items-center justify-center shrink-0 z-10">
                              <step.icon className="w-4 h-4 text-[#FFCA40]" />
                           </div>
                           <div>
                              <h4 className="text-white font-bold">{t(step.titleKey, step.titleFallback)}</h4>
                              <p className="text-sm text-slate-400 leading-relaxed">{t(step.descKey, step.descFallback)}</p>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            </div>

            {/* Right: example escalation summary */}
            <div className="relative">
               <div className="bg-[#0B162E]/70 rounded-3xl border border-white/10 overflow-hidden">
                  {/* Window chrome */}
                  <div className="bg-[#000B1F]/70 p-4 border-b border-white/5 flex items-center justify-between">
                     <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-red-400" />
                        <div className="w-3 h-3 rounded-full bg-yellow-400" />
                        <div className="w-3 h-3 rounded-full bg-green-400" />
                     </div>
                     <div className="text-xs font-bold text-slate-500 tracking-widest uppercase">
                       {t('landing.how.preview.topbar', 'Dasbor Konselor')}
                     </div>
                  </div>

                  {/* Example summary — labeled as an example, no invented metrics */}
                  <div className="p-8 space-y-6">
                     <div className="flex items-start justify-between gap-4">
                        <div>
                           <div className="text-xs text-slate-500 uppercase mb-1">
                             {t('landing.how.preview.badge_example', 'Contoh')}
                           </div>
                           <div className="text-xl font-bold text-white">
                             {t('landing.how.preview.heading', 'Ringkasan eskalasi')}
                           </div>
                        </div>
                        <div className="px-3 py-1 bg-[#4ADE80]/10 text-[#4ADE80] rounded-full text-xs font-bold border border-[#4ADE80]/20 whitespace-nowrap">
                           {t('landing.how.preview.status_pending', 'Menunggu Ditinjau')}
                        </div>
                     </div>

                     <div className="bg-[#000B1F]/70 rounded-xl p-4 border border-white/5">
                        <div className="text-xs text-slate-500 uppercase mb-2">
                          {t('landing.how.preview.summary_label', 'Ringkasan Aika')}
                        </div>
                        <p className="text-slate-300 text-sm leading-relaxed">
                           {t('landing.how.preview.summary_before', '"Pengguna menunjukkan tanda ')}
                           <span className="text-white font-bold">
                             {t('landing.how.preview.summary_term1', 'kecemasan akademik')}
                           </span>
                           {t('landing.how.preview.summary_mid', ' dan menyebut ')}
                           <span className="text-white font-bold">
                             {t('landing.how.preview.summary_term2', 'gangguan tidur')}
                           </span>
                           {t('landing.how.preview.summary_after', '. Latihan grounding (napas 4-7-8) sudah dicoba, lalu pengguna meminta bicara dengan manusia."')}
                        </p>
                     </div>

                     <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
                        <FiAlertTriangle className="w-4 h-4 text-[#FFCA40] shrink-0" aria-hidden="true" />
                        {t('landing.how.preview.notice', 'Konselor meninjau ringkasan sebelum kasus diteruskan.')}
                     </div>

                     <button
                       type="button"
                       className="w-full py-3 bg-[#FFCA40] hover:bg-[#FFD770] text-[#000B1F] font-bold rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B162E]"
                     >
                        {t('landing.how.preview.cta', 'Terima Kasus & Buka Chat')}
                     </button>
                  </div>
               </div>

               {/* Caption */}
               <div className="mt-4 text-center">
                  <p className="text-sm text-slate-500">
                     {t('landing.how.preview.caption', 'Konselor menerima ringkasan terstruktur sehingga bisa menindaklanjuti lebih cepat.')}
                  </p>
               </div>
            </div>

        </div>

      </div>
    </section>
  );
}
