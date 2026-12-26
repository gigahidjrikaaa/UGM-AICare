"use client";

import Link from 'next/link';
import { motion } from 'framer-motion';
import { FaArrowLeft, FaExclamationTriangle, FaRedo } from 'react-icons/fa';
import { FOCUS_RING } from '@/components/ui/a11y';
import { useI18n } from '@/i18n/I18nProvider';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useI18n();

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#001D58] to-[#00308F] flex flex-col">
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
            className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 overflow-hidden shadow-xl"
          >
            {/* Illustration */}
            <div className="bg-gradient-to-r from-[#001545] to-[#173a7a] p-6 flex justify-center">
              <div className="h-32 w-32 rounded-full bg-[#FFCA40]/20 flex items-center justify-center">
                <FaExclamationTriangle className="text-[#FFCA40] text-5xl" aria-hidden="true" />
              </div>
            </div>

            {/* Message */}
            <div className="p-6 text-center">
              <h1 className="text-3xl font-bold text-white mb-2">{t('error.title')}</h1>
              <p className="text-gray-300 mb-4">{t('error.description')}</p>
              {error.digest && (
                <p className="mb-6 text-xs text-white/65">
                  {t('error.reference_id')}{' '}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-white/85">
                    {error.digest}
                  </code>
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  type="button"
                  onClick={reset}
                  className={`px-6 py-2 bg-[#FFCA40] text-[#001D58] rounded-full font-bold flex items-center justify-center w-full sm:w-auto transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.03] active:scale-[0.97] ${FOCUS_RING}`}
                >
                  <FaRedo className="mr-2" aria-hidden="true" />
                  {t('error.try_again')}
                </button>
                <Link
                  href="/"
                  className={`px-6 py-2 bg-white/20 text-white rounded-full font-bold flex items-center justify-center w-full sm:w-auto backdrop-blur-sm transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/25 hover:scale-[1.03] active:scale-[0.97] ${FOCUS_RING}`}
                >
                  <FaArrowLeft className="mr-2" aria-hidden="true" />
                  {t('error.back_home')}
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </main>
  );
}
