'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Phone, ChevronUp, X } from 'lucide-react';
import { CRISIS_HOTLINE_LIST } from '@/lib/crisisContacts';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';
import { useI18n } from '@/i18n/I18nProvider';

/**
 * Persistent in-chat emergency affordance. Crisis support must never depend
 * on the AI pipeline having parsed the message correctly — this button is
 * always visible near the composer and opens the canonical hotline list.
 */
export function CrisisHelpButton() {
  const { t, locale } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#E88D72]/35 bg-[#E88D72]/13 px-3.5 py-2 text-xs font-semibold text-[#F7C6B6] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E88D72]/55 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/20 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#E88D72]" aria-hidden="true" />
        <span>{t('aika.crisis.button')}</span>
        <ChevronUp
          className={`h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label={t('aika.crisis.title')}
          className="absolute bottom-full left-0 z-40 mb-3 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#E88D72]/30 bg-[#04112E] p-4 shadow-[0_24px_64px_-20px_rgba(0,0,0,0.85)]"
        >
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#F8FAFC]">
                {t('aika.crisis.title')}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {t('aika.crisis.subtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label={t('aika.crisis.close_aria')}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.06] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white ${SANCTUARY_MOTION.control} ${FOCUS_RING}`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <ul className="space-y-2">
            {CRISIS_HOTLINE_LIST.map((resource) => (
              <li key={resource.id}>
                <a
                  href={resource.telHref}
                  className={`flex min-h-11 items-start gap-3 rounded-xl border border-white/10 bg-[#021029]/85 p-3 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E88D72]/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#071A42] ${SANCTUARY_MOTION.surface} ${SANCTUARY_MOTION.hoverLift} ${FOCUS_RING}`}
                >
                  <Phone
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#E88D72]"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-[#F8FAFC]">
                      {resource.title}
                    </span>
                    <span className="mt-0.5 block font-mono text-xs tabular-nums text-[#F7C6B6]">
                      {resource.displayPhone}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-slate-300">
                      {locale === 'en' ? resource.descriptionEn : resource.descriptionId}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <Link
            href="/resources"
            className={`mt-3 flex min-h-10 items-center justify-center rounded-xl border border-[#FFCA40]/30 bg-[#FFCA40]/12 px-3 py-2 text-xs font-semibold text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/55 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFCA40]/20 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
            onClick={() => setIsOpen(false)}
          >
            {t('aika.crisis.view_all')}
          </Link>
        </div>
      )}
    </div>
  );
}
