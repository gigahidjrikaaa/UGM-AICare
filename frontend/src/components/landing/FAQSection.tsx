"use client";

import { useReducedMotion } from 'framer-motion';
import { Disclosure } from '@headlessui/react';
import { ArrowRight } from 'lucide-react';
import { CaretGlyph, CompassGlyph } from '@/components/landing/CustomGlyphs';
import { FOCUS_RING } from '@/components/ui/a11y';
import { useI18n } from '@/i18n/I18nProvider';
import Link from 'next/link';

const faqs = [
  {
    qKey: 'landing.faq.q1',
    qDefault: 'Apakah Aika menggantikan konselor profesional?',
    aKey: 'landing.faq.a1',
    aDefault: 'Tidak. Aika adalah langkah awal: tempat untuk refleksi, mencoba alat coping, dan menyiapkan diri untuk bicara dengan konselor manusia. Jika kamu ingin bantuan profesional, Aika bisa mengarahkanmu ke layanan kampus.'
  },
  {
    qKey: 'landing.faq.q2',
    qDefault: 'Bagaimana jika aku sedang krisis?',
    aKey: 'landing.faq.a2',
    aDefault: 'Jika kamu merasa berisiko menyakiti diri sendiri atau orang lain, anggap ini sebagai kondisi mendesak. Gunakan layanan darurat (112), SEJIWA (119), atau hubungi sumber dukungan UGM. Aika bisa menampilkan sumber daya krisis dan langkah grounding, tetapi bukan pengganti penanganan darurat.'
  },
  {
    qKey: 'landing.faq.q3',
    qDefault: 'Bagaimana dengan privasi dan data?',
    aKey: 'landing.faq.a3',
    aDefault: 'UGM-AICare dirancang dengan mempertimbangkan privasi. Kami meminimalkan pengumpulan data dan berupaya melindungi percakapan dengan praktik keamanan standar. Jika kamu memilih membagikan informasi untuk konseling atau tindak lanjut, itu bersifat opt-in. Kamu dapat meminta penghapusan data.'
  },
  {
    qKey: 'landing.faq.q4',
    qDefault: 'Apakah gratis untuk mahasiswa?',
    aKey: 'landing.faq.a4',
    aDefault: 'UGM-AICare ditujukan sebagai platform dukungan mahasiswa. Akses dan eligibilitas bergantung pada program atau deployment UGM saat ini. Produk ini seharusnya tidak mengharuskan pembayaran untuk memulai percakapan.'
  },
  {
    qKey: 'landing.faq.q5',
    qDefault: 'Apa yang membedakan Aika?',
    aKey: 'landing.faq.a5',
    aDefault: 'Dibangun untuk keseharian mahasiswa UGM: fokus pada langkah praktis, mendukung jurnal dan check-in, serta membantu kamu menjangkau layanan dukungan kampus saat kamu ingin bicara dengan profesional.'
  }
];

export default function FAQSection() {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="py-24 bg-transparent relative border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">

        <div className="grid lg:grid-cols-12 gap-12 lg:gap-24">

            {/* Left Column: Header & Support Card */}
            <div className="lg:col-span-5 space-y-8">
                <div>
                    <h2 className="text-4xl lg:text-5xl font-black text-white mb-6 leading-tight">
                        {t('landing.faq.title_line1', 'Punya pertanyaan?')} <br/>
                        <span className="text-[#FFCA40]">{t('landing.faq.title_line2', 'Ini jawaban singkatnya.')}</span>
                    </h2>
                    <p className="text-slate-400 text-lg leading-relaxed mb-8">
                        {t('landing.faq.subtitle', 'Beberapa hal yang sering ditanyakan mahasiswa sebelum mencoba Aika.')}
                    </p>
                </div>

                {/* Contact Card */}
                <div className="bg-[#021029]/80 rounded-3xl p-6 border border-white/10 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-6 opacity-10">
                        <CompassGlyph className="w-24 h-24 text-white" />
                    </div>

                    <h3 className="text-xl font-bold text-white mb-2 relative z-10">{t('landing.faq.more_title', 'Masih punya pertanyaan?')}</h3>
                    <p className="text-slate-400 text-sm mb-6 relative z-10">
                        {t('landing.faq.more_subtitle', 'Bicara dengan Aika atau hubungi tim dukungan.')}
                    </p>

                    <Link
                      href="/aika"
                      className={`inline-flex items-center gap-1.5 text-[#FFCA40] font-bold text-sm hover:underline relative z-10 rounded-sm ${FOCUS_RING}`}
                    >
                        {t('landing.final.cta', 'Mulai percakapan')}
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                </div>
            </div>

            {/* Right Column: Accordion */}
            <div className="lg:col-span-7">
                <div className="space-y-4">
                  {faqs.map((faq) => (
                     <Disclosure key={faq.qKey}>
                          {({ open }) => (
                            <div className={`
                                group bg-[#000B1F]/40 rounded-2xl border transition-colors
                                ${open ? 'border-[#FFCA40]/50 bg-[#000B1F]/80' : 'border-white/5 hover:border-white/10'}
                            `}>
                              <Disclosure.Button className="w-full px-8 py-6 flex items-start justify-between text-left">
                                <span className={`text-lg font-semibold transition-colors ${open ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>
                                    {t(faq.qKey, faq.qDefault)}
                                </span>
                                <div className={`ml-4 p-1 rounded-full border transition-colors ${open ? 'bg-[#FFCA40] border-[#FFCA40] text-[#000B1F]' : 'border-slate-600 text-slate-400'}`}>
                                    <CaretGlyph className={`w-4 h-4 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
                                </div>
                              </Disclosure.Button>

                              <div
                                className={`grid ${shouldReduceMotion ? '' : 'transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none'} ${
                                  open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                                }`}
                                aria-hidden={!open}
                              >
                                <Disclosure.Panel static className="overflow-hidden">
                                  <div
                                    className={`px-8 pb-8 text-slate-400 leading-relaxed ${shouldReduceMotion ? '' : 'transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none'} ${
                                      open ? 'translate-y-0' : '-translate-y-1'
                                    }`}
                                  >
                                    {t(faq.aKey, faq.aDefault)}
                                  </div>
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
