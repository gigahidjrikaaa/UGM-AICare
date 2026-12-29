'use client';

import React, { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity } from 'lucide-react';
import { ActivityLogPanel } from '@/components/features/aika/ActivityLogPanel';
import {
  FOCUS_RING,
  SANCTUARY_EASING,
  SANCTUARY_MOTION,
} from '@/lib/designSystem';
import { useI18n } from '@/i18n/I18nProvider';
import type { ActivityLog } from '@/types/activity';
import type { AikaMetadata } from '@/hooks/useAika';

export const AIKA_SIDEBAR_EVENT = 'aika:sidebar-state';

export interface AikaSidebarStateDetail {
  isOpen: boolean;
}

interface AikaSidebarPanelProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  activities: ActivityLog[];
  showThinkingTrace: boolean;
  lastMetadata: AikaMetadata | null;
}

/**
 * Collapsible right-side Aika Activity Log panel with floating pull-tab toggle.
 * Renders as a docked flex column on desktop and a slide-over drawer on narrow viewports.
 */
export const AikaSidebarPanel = React.memo(function AikaSidebarPanel({
  isOpen,
  onOpen,
  onClose,
  activities,
  showThinkingTrace,
  lastMetadata,
}: AikaSidebarPanelProps) {
  const { t } = useI18n();

  const visibleActivities = useMemo(
    () =>
      showThinkingTrace
        ? activities
        : activities.filter((a) => a.activity_type !== 'reasoning_trace'),
    [activities, showThinkingTrace],
  );

  // Notify floating right-edge panels (e.g. InterventionPlansSidebar) so they offset cleanly
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent<AikaSidebarStateDetail>(AIKA_SIDEBAR_EVENT, {
        detail: { isOpen },
      }),
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent<AikaSidebarStateDetail>(AIKA_SIDEBAR_EVENT, {
          detail: { isOpen: false },
        }),
      );
    };
  }, [isOpen]);

  return (
    <>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="aika-sidebar-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: SANCTUARY_EASING }}
            onClick={onClose}
            className="fixed inset-0 top-18 md:top-20 z-75 bg-[#021029]/70 lg:hidden"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <AnimatePresence initial={false} mode="popLayout">
        {isOpen && (
          <motion.aside
            key="aika-sidebar"
            data-aika-sidebar="open"
            layout
            initial={{ opacity: 0, x: 48 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 48 }}
            transition={{ duration: 0.22, ease: SANCTUARY_EASING }}
            className="fixed inset-y-0 right-0 top-18 md:top-20 z-80 flex w-[min(22rem,calc(100vw-2rem))] origin-right flex-col overflow-hidden border-l border-white/10 bg-[#04112E] lg:static lg:inset-auto lg:z-auto lg:w-80 xl:w-96 lg:shrink-0 lg:bg-[#021029]/85"
          >
            <div className="flex-1 min-h-0">
              <ActivityLogPanel
                activities={visibleActivities}
                metadata={lastMetadata}
                embedded={true}
                onClose={onClose}
              />
            </div>

            <div className="border-t border-white/10 bg-[#021029]/60 px-4 py-3 text-center">
              <p className="text-xs leading-relaxed text-slate-400">
                {t('aika.sidebar.disclaimer')}
              </p>
              <p className="mt-1 text-[11px] font-medium text-slate-500">UGM AICare</p>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {!isOpen && (
          <motion.button
            key="aika-panel-tag"
            initial={{ x: 32, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 32, opacity: 0 }}
            transition={{ duration: 0.2, ease: SANCTUARY_EASING }}
            type="button"
            onClick={onOpen}
            className={`fixed right-0 top-24 z-50 min-h-11 origin-right rounded-l-xl border border-r-0 border-white/10 bg-[#04112E]/95 px-3 py-2.5 text-slate-200 shadow-[0_16px_36px_-20px_rgba(0,0,0,0.8)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#071A42] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
            aria-label={t('aika.sidebar.open_aria')}
          >
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 shrink-0 text-[#FFCA40]" aria-hidden="true" />
              <span className="hidden whitespace-nowrap text-xs font-semibold sm:inline">
                {t('aika.sidebar.button')}
              </span>
            </div>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
});
