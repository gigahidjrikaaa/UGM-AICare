"use client";

import Image from 'next/image';
import { motion } from 'framer-motion';
import { CompassGlyph, BridgeGlyph, ShieldWaveGlyph } from '@/components/landing/CustomGlyphs';
import { useI18n } from '@/i18n/I18nProvider';

const features = [
  {
    titleKey: 'landing.benefits.card1.title',
    titleFallback: 'Safety-minded support',
    descKey: 'landing.benefits.card1.desc',
    descFallback: 'If your messages suggest you may be in danger, Aika prioritizes safety: it can surface crisis resources and encourage reaching out to real people.',
    icon: ShieldWaveGlyph,
    span: "md:col-span-4 lg:col-span-4"
  },
  {
    titleKey: 'landing.benefits.card2.title',
    titleFallback: 'Small steps, tailored to you',
    descKey: 'landing.benefits.card2.desc',
    descFallback: 'You can ask for practical coping techniques and a plan you can actually try today, not a generic list of advice.',
    icon: CompassGlyph,
    span: "md:col-span-4 lg:col-span-4"
  },
  {
    titleKey: 'landing.benefits.card3.title',
    titleFallback: 'Bridge to campus support',
    descKey: 'landing.benefits.card3.desc',
    descFallback: 'When it is time to talk with a professional, Aika can guide you toward UGM services and help you prepare what to say.',
    icon: BridgeGlyph,
    span: "md:col-span-4 lg:col-span-4"
  }
];

export default function BenefitsSection() {
  const { t } = useI18n();

  return (
    <section className="min-h-screen flex flex-col justify-center py-20 bg-transparent relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl lg:text-5xl font-bold text-white mb-6">
            {t('landing.benefits.title_line1', 'Not a lecture.')}{' '}
            <span className="text-[#FFCA40]">{t('landing.benefits.title_line2', 'A place to start.')}</span>
          </h2>
          <p className="text-slate-400 text-lg leading-relaxed">
            {t('landing.benefits.subtitle', 'Designed for UGM students: practical support now, and a clear path to professional help when you want it.')}
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-12 gap-6">
          
          {/* Main Large Feature */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="md:col-span-8 lg:col-span-8 bg-[#021029]/70 backdrop-blur-md rounded-3xl p-8 border border-white/5 relative overflow-hidden group"
          >
             <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                <CompassGlyph className="w-32 h-32 text-[#FFCA40]" />
             </div>
             <div className="relative z-10">
                <div className="w-12 h-12 rounded-xl bg-[#000B1F] flex items-center justify-center mb-6 border border-white/10">
                  <CompassGlyph className="w-6 h-6 text-[#FFCA40]" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">
                  {t('landing.benefits.main.title', "Coping tools for what you're feeling")}
                </h3>
                <p className="text-slate-400 mb-8 max-w-lg">
                  {t('landing.benefits.main.desc', 'Aika suggests concrete steps you can try right away: guided breathing, grounding, and ways to reframe a thought.')}
                </p>
                <div className="grid grid-cols-2 gap-4">
                   {['Anxiety Management', 'Academic Stress', 'Sleep Hygiene', 'Social Connection'].map((tag) => (
                      <div key={tag} className="flex items-center gap-2 text-sm text-slate-300 bg-[#000B1F]/50 p-3 rounded-lg border border-white/5">
                        {tag}
                      </div>
                   ))}
                </div>
             </div>
          </motion.div>

          {/* Side Tall Feature - Image */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="md:col-span-4 lg:col-span-4 bg-[#021029]/70 backdrop-blur-md rounded-3xl border border-white/5 relative overflow-hidden min-h-[400px]"
          >
             <Image 
               src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=800&auto=format&fit=crop" 
               alt="Students" 
               fill 
               className="object-cover opacity-60 group-hover:opacity-80 transition-opacity" 
             />
             <div className="absolute inset-0 bg-gradient-to-t from-[#021029]/80 to-transparent" />
             <div className="absolute bottom-0 left-0 p-8">
                <h3 className="text-xl font-bold text-white mb-2">{t('landing.benefits.side.title', 'Open anytime')}</h3>
                <p className="text-slate-400 text-sm">{t('landing.benefits.side.desc', 'Support that fits between classes, on your schedule.')}</p>
             </div>
          </motion.div>

          {/* Bottom Row - Three Columns */}
          {features.map((feature, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 + (idx * 0.1) }}
              className={`${feature.span} bg-[#021029]/70 backdrop-blur-md rounded-3xl p-6 border border-white/5 hover:border-white/10 transition-colors`}
            >
               <feature.icon className="w-8 h-8 text-[#4ADE80] mb-4" />
               <h4 className="text-lg font-bold text-white mb-2">{t(feature.titleKey, feature.titleFallback)}</h4>
               <p className="text-sm text-slate-400">{t(feature.descKey, feature.descFallback)}</p>
            </motion.div>
          ))}

        </div>
      </div>
    </section>
  );
}
