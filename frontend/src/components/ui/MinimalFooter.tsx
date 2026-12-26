'use client';

import Link from 'next/link';
import { useI18n } from '@/i18n/I18nProvider';
import FooterLocaleToggle from './FooterLocaleToggle';

const MINIMAL_LINK_CLASS =
  'rounded text-xs text-slate-300/90 transition-[color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFCA40] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#000D2B]';

/**
 * Minimal utility footer for auth and static public pages.
 * Shares visual tokens and locale switching with the primary Footer.
 */
export default function MinimalFooter() {
  const { t } = useI18n();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-white/[0.08] bg-[#000D2B]/70 backdrop-blur-sm text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-xs text-slate-400 tabular-nums">
            © {currentYear} UGM-AICare · {t('footer.copyright', 'Universitas Gadjah Mada')}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <nav className="flex items-center gap-4" aria-label={t('footer.col.legal', 'Legal & Bahasa')}>
              <Link href="/privacy" className={MINIMAL_LINK_CLASS}>
                {t('footer.link.privacy_short', 'Privasi')}
              </Link>
              <Link href="/terms" className={MINIMAL_LINK_CLASS}>
                {t('footer.link.terms_short', 'Syarat')}
              </Link>
              <Link href="/about" className={MINIMAL_LINK_CLASS}>
                {t('footer.link.about_short', 'Tentang')}
              </Link>
              <Link href="/resources" className={MINIMAL_LINK_CLASS}>
                {t('footer.link.resources', 'Sumber Daya')}
              </Link>
            </nav>
            <FooterLocaleToggle />
          </div>
        </div>

        <p className="mt-3 text-center text-[11px] text-slate-400/75 sm:text-left">
          {t(
            'footer.disclaimer',
            'Aika adalah asisten AI, bukan pengganti layanan medis atau psikologis profesional.',
          )}
        </p>
      </div>
    </footer>
  );
}
