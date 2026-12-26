'use client';

import { useI18n } from '@/i18n/I18nProvider';

const LOCALES = [
  { code: 'id', label: 'ID' },
  { code: 'en', label: 'EN' },
] as const;

/**
 * Tactile segmented locale toggle shared across public footers.
 */
export default function FooterLocaleToggle() {
  const { locale, setLocale, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t('footer.language.label', 'Bahasa')}
      className="inline-flex items-center rounded-lg border border-white/10 bg-white/[0.03] p-0.5"
    >
      {LOCALES.map(({ code, label }) => {
        const isActive = locale === code;
        return (
          <button
            key={code}
            type="button"
            aria-pressed={isActive}
            onClick={() => setLocale(code)}
            className={`inline-flex min-h-11 min-w-11 items-center justify-center px-3 py-2 text-xs font-medium tracking-wide rounded-md transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]/60 ${
              isActive
                ? 'bg-white/12 text-[#FFCA40] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                : 'text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
