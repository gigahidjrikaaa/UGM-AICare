'use client';

import Image from 'next/image';
import { useI18n } from '@/i18n/I18nProvider';

/**
 * Full-screen loading indicator for Aika Chat initialization & auth checks.
 */
export function AikaLoadingState() {
  const { t } = useI18n();

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-screen w-screen items-center justify-center bg-[#001D58] text-[#F8FAFC]"
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="relative h-16 w-16">
          <div className="h-16 w-16 animate-spin rounded-full border-2 border-white/10 border-t-[#FFCA40] motion-reduce:animate-none" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Image src="/UGM_Lambang.png" alt="UGM" width={30} height={30} />
          </div>
        </div>
        <p className="text-sm font-medium text-slate-300">{t('aika.loading.label')}</p>
      </div>
    </div>
  );
}
