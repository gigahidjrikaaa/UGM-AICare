'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowUp, ArrowUpRight, Github, PhoneCall } from 'lucide-react';
import { FaLinkedinIn } from '@/icons';
import { useI18n } from '@/i18n/I18nProvider';
import { SEJIWA } from '@/lib/crisisContacts';
import FooterLocaleToggle from './FooterLocaleToggle';

const LINK_TRANSITION =
  'transition-[color,background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none';
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#000D2B]';

/**
 * Grounded editorial footer for the landing page.
 * Renders statically (no below-the-fold scroll reveals) with an immediate
 * care strip, Indonesian-first navigation, locale toggle, and calm micro-interactions.
 */
export default function Footer() {
  const { t } = useI18n();
  const currentYear = new Date().getFullYear();

  const handleBackToTop = () => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
    const scrollContainer = document.getElementById('app-scroll-container');
    if (scrollContainer && scrollContainer.scrollTop > 0) {
      scrollContainer.scrollTo({ top: 0, behavior });
      return;
    }
    window.scrollTo({ top: 0, behavior });
  };

  return (
    <footer className="relative mt-auto border-t border-white/[0.08] bg-[#000D2B]/80 backdrop-blur-md text-white">
      {/* Whisper-thin gold hairline accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-linear-to-r from-transparent via-[#FFCA40]/35 to-transparent"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8">
        {/* Crisis & immediate care strip */}
        <div className="mb-10 flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 text-xs sm:text-[13px] text-slate-200">
            <PhoneCall className="h-4 w-4 shrink-0 text-[#FFCA40]" aria-hidden="true" />
            <span>{t('footer.crisis.prompt', 'Sedang dalam krisis atau butuh bantuan segera?')}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={SEJIWA.telHref}
              title={SEJIWA.extensionHintId}
              aria-label={`${t('footer.crisis.hotline', `Layanan ${SEJIWA.shortLabel}`)} (${SEJIWA.extensionHintId})`}
              className={`inline-flex items-center gap-1.5 rounded-lg border border-[#FFCA40]/30 bg-[#FFCA40]/12 px-3 py-1.5 text-xs font-medium text-[#FFCA40] tabular-nums active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFCA40]/18 ${LINK_TRANSITION} ${FOCUS_RING}`}
            >
              {t('footer.crisis.hotline', `Layanan ${SEJIWA.shortLabel}`)}
            </a>
            <Link
              href="/resources"
              className={`group inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/20 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.08] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white ${LINK_TRANSITION} ${FOCUS_RING}`}
            >
              <span>{t('footer.crisis.resources', 'Sumber Daya & Konseling UGM')}</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        {/* 12-column editorial grid */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand column */}
          <div className="md:col-span-5">
            <Link
              href="/"
              className={`group inline-flex items-center rounded-lg mb-3 active:scale-[0.98] ${LINK_TRANSITION} ${FOCUS_RING}`}
            >
              <Image
                src="/UGM_Lambang.png"
                alt="UGM Logo"
                width={36}
                height={36}
                loading="eager"
                className="h-9 w-9 shrink-0 object-contain"
              />
              <div className="ml-2.5">
                <h2 className="text-base font-bold leading-tight text-white transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[#FFCA40]">
                  UGM-AICare
                </h2>
                <p className="text-xs text-[#FFCA40]/85">
                  {t('footer.tagline', 'Dukungan Kesehatan Mental Mahasiswa UGM')}
                </p>
              </div>
            </Link>

            <p className="mb-5 max-w-sm text-[13px] leading-relaxed text-slate-300/90">
              {t(
                'footer.description',
                'Pendamping reflektif berbasis AI untuk mahasiswa UGM — membantu kamu melambat, merapikan pikiran, dan terhubung ke layanan kampus.',
              )}
            </p>

            <div className="flex items-center gap-2">
              <SocialLink
                href="https://github.com/gigahidjrikaaa/UGM-AICare"
                icon={<Github className="h-4 w-4" aria-hidden="true" />}
                label="GitHub"
              />
              <SocialLink
                href="https://linkedin.com/in/gigahidjrikaaa"
                icon={<FaLinkedinIn size={14} aria-hidden="true" />}
                label="LinkedIn"
              />
            </div>
          </div>

          {/* Platform column */}
          <div className="md:col-span-2">
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#FFCA40]/90">
              {t('footer.col.platform', 'Platform')}
            </h3>
            <nav className="space-y-2.5" aria-label={t('footer.col.platform', 'Platform')}>
              <FooterLink href="/aika">{t('footer.link.aika', 'Bicara dengan Aika')}</FooterLink>
              <FooterLink href="/signin">{t('footer.link.signin', 'Masuk')}</FooterLink>
              <FooterLink href="/resources">{t('footer.link.resources', 'Sumber Daya')}</FooterLink>
              <FooterLink href="/about/features">{t('footer.link.features', 'Fitur')}</FooterLink>
            </nav>
          </div>

          {/* About column */}
          <div className="md:col-span-2">
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#FFCA40]/90">
              {t('footer.col.about', 'Tentang')}
            </h3>
            <nav className="space-y-2.5" aria-label={t('footer.col.about', 'Tentang')}>
              <FooterLink href="/about/aika">{t('footer.link.about_aika', 'Tentang Aika')}</FooterLink>
              <FooterLink href="/about/research">{t('footer.link.research', 'Riset & Metodologi')}</FooterLink>
              <FooterLink href="/about/instruments">{t('footer.link.instruments', 'Instrumen Klinis')}</FooterLink>
              <FooterLink href="/about/privacy">{t('footer.link.about_privacy', 'Privasi & Data')}</FooterLink>
            </nav>
          </div>

          {/* Legal & Language column */}
          <div className="md:col-span-3">
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#FFCA40]/90">
              {t('footer.col.legal', 'Legal & Bahasa')}
            </h3>
            <nav className="space-y-2.5 mb-5" aria-label={t('footer.col.legal', 'Legal & Bahasa')}>
              <FooterLink href="/privacy">{t('footer.link.privacy', 'Kebijakan Privasi')}</FooterLink>
              <FooterLink href="/terms">{t('footer.link.terms', 'Syarat & Ketentuan')}</FooterLink>
            </nav>
            <div className="flex flex-col items-start gap-1.5">
              <span className="text-[11px] text-slate-400">
                {t('footer.language.label', 'Bahasa')}
              </span>
              <FooterLocaleToggle />
            </div>
          </div>
        </div>

        {/* Bottom utility bar */}
        <div className="mt-10 flex flex-col gap-4 border-t border-white/[0.08] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-400 tabular-nums">
            © {currentYear} UGM-AICare · {t('footer.copyright', 'Universitas Gadjah Mada')}
          </p>

          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <p className="max-w-md text-xs text-slate-400/80 sm:text-right">
              {t(
                'footer.disclaimer',
                'Aika adalah asisten AI, bukan pengganti layanan medis atau psikologis profesional.',
              )}
            </p>
            <button
              type="button"
              onClick={handleBackToTop}
              aria-label={t('footer.back_to_top', 'Kembali ke atas')}
              className={`inline-flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-300 active:scale-[0.96] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/40 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFCA40] ${LINK_TRANSITION} ${FOCUS_RING}`}
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

interface SocialLinkProps {
  href: string;
  icon: React.ReactNode;
  label: string;
}

function SocialLink({ href, icon, label }: SocialLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className={`flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-300 active:scale-[0.96] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/40 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFCA40] ${LINK_TRANSITION} ${FOCUS_RING}`}
    >
      {icon}
    </a>
  );
}

interface FooterLinkProps {
  href: string;
  children: React.ReactNode;
}

function FooterLink({ href, children }: FooterLinkProps) {
  return (
    <Link
      href={href}
      className={`block w-fit rounded text-[13px] text-slate-300 active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFCA40] ${LINK_TRANSITION} ${FOCUS_RING}`}
    >
      {children}
    </Link>
  );
}
