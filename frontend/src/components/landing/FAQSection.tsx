"use client";

import { motion } from 'framer-motion';
import { Disclosure } from '@headlessui/react';
import { CaretGlyph, CompassGlyph } from '@/components/landing/CustomGlyphs';
import { useI18n } from '@/i18n/I18nProvider';
import Link from 'next/link';

const faqs = [
  {
    qKey: 'landing.faq.q1',
    qDefault: 'Does Aika replace professional counselors?',
    aKey: 'landing.faq.a1',
    aDefault: 'No. Aika is a first step: a place to reflect, try coping tools, and prepare to talk to a human counselor. If you want professional help, Aika can guide you toward campus services.'
  },
  {
    qKey: 'landing.faq.q2',
    qDefault: "What if I'm in crisis?",
    aKey: 'landing.faq.a2',
    aDefault: 'If you feel at risk of harming yourself or others, please treat it as urgent. Use emergency services (112), SEJIWA (119), or contact UGM support resources. Aika can surface crisis resources and grounding steps, but it is not a substitute for emergency care.'
  },
  {
    qKey: 'landing.faq.q3',
    qDefault: 'What about privacy and data?',
    aKey: 'landing.faq.a3',
    aDefault: 'UGM-AICare is designed with privacy in mind. We minimize data collection and aim to protect conversations with standard security practices. If you choose to share information for counseling or follow-up, that is opt-in. You can request deletion of your data.'
  },
  {
    qKey: 'landing.faq.q4',
    qDefault: 'Is it free for students?',
    aKey: 'landing.faq.a4',
    aDefault: 'UGM-AICare is intended as a student support platform. Access and eligibility depend on the current UGM program or deployment. The product should not require payment to start a conversation.'
  },
  {
    qKey: 'landing.faq.q5',
    qDefault: 'What makes Aika different?',
    aKey: 'landing.faq.a5',
    aDefault: 'It is built around UGM student life: it focuses on practical next steps, supports journaling and check-ins, and helps you reach campus support services when you want to talk to a professional.'
  }
];

export default function FAQSection() {
  const { t } = useI18n();

  return (
    <section className="min-h-screen flex flex-col justify-center py-20 bg-transparent relative border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-24">
            
            {/* Left Column: Header & Support Card */}
            <div className="lg:col-span-5 space-y-8">
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                >
                    <h2 className="text-4xl lg:text-5xl font-black text-white mb-6 leading-tight">
                        {t('landing.faq.title_line1', 'Got questions?')} <br/>
                        <span className="text-[#FFCA40]">{t('landing.faq.title_line2', 'Here are quick answers.')}</span>
                    </h2>
                    <p className="text-slate-400 text-lg leading-relaxed mb-8">
                        {t('landing.faq.subtitle', 'A few things students often ask before trying Aika.')}
                    </p>
                </motion.div>

                {/* Contact Card */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2 }}
                    className="bg-[#021029]/80 backdrop-blur-md rounded-3xl p-6 border border-white/10 relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 p-6 opacity-10">
                        <CompassGlyph className="w-24 h-24 text-white" />
                    </div>
                    
                    <h3 className="text-xl font-bold text-white mb-2 relative z-10">{t('landing.faq.more_title', 'Still have questions?')}</h3>
                    <p className="text-slate-400 text-sm mb-6 relative z-10">
                        {t('landing.faq.more_subtitle', 'Talk to Aika or reach out to the support team.')}
                    </p>

                    <Link href="/aika" className="inline-flex items-center text-[#FFCA40] font-bold text-sm hover:underline relative z-10">
                        {t('landing.final.cta', 'Start a conversation')} &rarr;
                    </Link>
                </motion.div>
            </div>

            {/* Right Column: Accordion */}
            <div className="lg:col-span-7">
                <div className="space-y-4">
                  {faqs.map((faq, idx) => (
                     <motion.div 
                        key={idx}
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: idx * 0.1 }}
                     >
                        <Disclosure>
                          {({ open }) => (
                            <div className={`
                                group bg-[#000B1F]/40 backdrop-blur-sm rounded-2xl border transition-all duration-300
                                ${open ? 'border-[#FFCA40]/50 bg-[#000B1F]/80 shadow-[0_0_20px_rgba(255,202,64,0.1)]' : 'border-white/5 hover:border-white/10'}
                            `}>
                              <Disclosure.Button className="w-full px-8 py-6 flex items-start justify-between text-left">
                                <span className={`text-lg font-semibold transition-colors ${open ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>
                                    {t(faq.qKey, faq.qDefault)}
                                </span>
                                <div className={`ml-4 p-1 rounded-full border transition-all ${open ? 'bg-[#FFCA40] border-[#FFCA40] text-[#000B1F]' : 'border-slate-600 text-slate-400'}`}>
                                    <CaretGlyph className={`w-4 h-4 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
                                </div>
                              </Disclosure.Button>
                              
                              <Disclosure.Panel 
                                className="px-8 pb-8 text-slate-400 leading-relaxed"
                                as={motion.div}
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                              >
                                {t(faq.aKey, faq.aDefault)}
                              </Disclosure.Panel>
                            </div>
                          )}
                        </Disclosure>
                     </motion.div>
                  ))}
                </div>
            </div>

        </div>
      </div>
    </section>
  );
}
