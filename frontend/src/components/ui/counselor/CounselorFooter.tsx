"use client";

import FooterLocaleToggle from '@/components/ui/FooterLocaleToggle';
import { formatYear } from '@/i18n/formatDate';
import { useI18n } from '@/i18n/I18nProvider';

export default function CounselorFooter() {
  const { locale, t } = useI18n();
  const year = formatYear(new Date(), locale);

  return (
    <footer className="bg-[#021029] border-t border-white/10 px-6 py-4">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-3">
          <p>
            {t('counselor.footer.copyright', '© {year} Portal Konselor UGM AICare').replace(
              '{year}',
              year,
            )}
          </p>
          <span className="hidden sm:inline text-white/20" aria-hidden="true">
            •
          </span>
          <p>{t('counselor.footer.platform', 'Platform Layanan Klinis v1.0')}</p>
        </div>
        <FooterLocaleToggle />
      </div>
    </footer>
  );
}
