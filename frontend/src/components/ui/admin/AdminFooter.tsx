"use client";

import FooterLocaleToggle from '@/components/ui/FooterLocaleToggle';
import { formatYear } from '@/i18n/formatDate';
import { useI18n } from '@/i18n/I18nProvider';

export default function AdminFooter() {
  const { locale, t } = useI18n();
  const year = formatYear(new Date(), locale);

  return (
    <footer className="border-t border-white/[0.06] px-6 py-4">
      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="text-[11px] tracking-wide text-white/40">
          {t('admin.footer.copyright', '© {year} Panel Admin UGM-AICare. Seluruh hak cipta dilindungi.').replace(
            '{year}',
            year,
          )}
        </p>
        <FooterLocaleToggle />
      </div>
    </footer>
  );
}
