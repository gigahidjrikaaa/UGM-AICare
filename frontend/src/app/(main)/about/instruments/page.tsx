"use client";

import { motion } from 'framer-motion';
import { InformationCircleIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { INSTRUMENT_CONFIG, DIMENSION_LABELS } from '@/types/admin/screening';
import { FOCUS_RING } from '@/components/ui/a11y';
import { useI18n } from '@/i18n/I18nProvider';

export default function AboutInstrumentsPage() {
    const { t } = useI18n();

    return (
        <div className="min-h-screen bg-transparent pt-24 pb-14 px-4 sm:px-6 relative">

            <div className="max-w-6xl mx-auto relative z-10">
                {/* Page Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
                    className="text-center mb-16"
                >
                    <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
                        {t('instruments.title_lead')}{' '}
                        <span className="text-[#FFCA40]">{t('instruments.title_highlight')}</span>
                    </h1>
                    <p className="text-xl text-white/80 max-w-3xl mx-auto">
                        {t('instruments.description')}
                    </p>
                </motion.div>

                {/* Instruments Grid */}
                <motion.section
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.1, ease: [0.23, 1, 0.32, 1] }}
                    className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 md:p-12 mb-12"
                >
                    <div className="flex items-center gap-3 mb-8">
                        <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center border border-blue-500/30 shadow-lg">
                            <InformationCircleIcon className="w-6 h-6 text-blue-400" aria-hidden="true" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-white">{t('instruments.method_title')}</h2>
                            <p className="text-sm text-white/65 mt-1">
                                {t('instruments.method_desc')}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {Object.entries(INSTRUMENT_CONFIG).map(([dim, info], idx) => (
                            <motion.div
                                key={dim}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 0.2 + idx * 0.05, ease: [0.23, 1, 0.32, 1] }}
                                className="flex flex-col p-6 rounded-xl border border-white/10 bg-[#001D58]/40 hover:bg-white/5 hover:border-[#FFCA40]/30 transition-[background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group"
                            >
                                <div className="flex items-start justify-between gap-2 mb-3">
                                    <span className={`px-2 py-1 rounded text-xs font-mono font-bold ${info.color} bg-white/5 border border-white/5 shadow-sm`}>
                                        {info.code}
                                    </span>
                                    <span className="text-[10px] uppercase font-bold text-white/65 tracking-wider">
                                        {DIMENSION_LABELS[dim as keyof typeof DIMENSION_LABELS] || dim}
                                    </span>
                                </div>
                                <h3 className="text-lg font-bold text-white/90 mb-2 leading-tight group-hover:text-white">{info.name}</h3>
                                <p className="text-sm text-white/70 mb-4 leading-relaxed line-clamp-2 md:line-clamp-none">
                                    {info.description}
                                </p>
                                <div className="mt-auto pt-4 border-t border-white/10">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[10px] text-white/65 font-mono uppercase tracking-widest">
                                            {t('instruments.reference_label')}
                                        </span>
                                        <span className="text-[11px] text-white/75 font-medium text-right">{info.reference}</span>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </motion.section>

                {/* Back navigation */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.4, ease: [0.23, 1, 0.32, 1] }}
                    className="flex justify-center"
                >
                    <Link
                        href="/about"
                        className={`inline-flex items-center justify-center px-8 py-3 bg-white/10 backdrop-blur-md text-white rounded-full font-semibold border border-white/20 hover:bg-white/20 transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.03] active:scale-[0.98] shadow-lg ${FOCUS_RING}`}
                    >
                        {t('instruments.back_to_about')}
                    </Link>
                </motion.div>
            </div>
        </div>
    );
}
