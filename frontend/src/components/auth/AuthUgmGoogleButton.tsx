'use client';

import Link from 'next/link';
import { FaGoogle } from '@/icons';
import { useI18n } from '@/i18n/I18nProvider';
import { FOCUS_RING } from '@/components/ui/a11y';

export function AuthUgmGoogleButton() {
  const { t } = useI18n();

  return (
    <Link
      href="/signin-ugm"
      className={`group flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-[#FFCA40]/30 bg-white/[0.06] px-4 py-2.5 text-sm font-medium text-white active:scale-[0.985] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.1] transition-[background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <FaGoogle className="h-4 w-4 shrink-0 text-[#FFCA40]" aria-hidden="true" />
        <span className="truncate">
          {t('auth.ugm_google.cta', 'Lanjutkan dengan Google UGM')}
        </span>
      </span>
      <span className="shrink-0 rounded-md border border-[#FFCA40]/25 bg-[#FFCA40]/12 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[#FFCA40]">
        {t('auth.ugm_google.badge', 'UGM')}
      </span>
    </Link>
  );
}
