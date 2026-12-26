'use client';

import React, { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity } from 'lucide-react';
import { ActivityLogPanel } from '@/components/features/aika/ActivityLogPanel';
import { FOCUS_RING } from '@/components/ui/a11y';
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
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 top-18 md:top-20 z-75 bg-black/50 backdrop-blur-[2px] lg:hidden"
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
            initial={{ opacity: 0, x: 120 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 140 }}
            transition={{ type: 'spring', damping: 26, stiffness: 260, mass: 0.8 }}
            className="fixed inset-y-0 right-0 top-18 md:top-20 z-80 flex w-[min(22rem,calc(100vw-2rem))] flex-col origin-right border-l border-white/10 bg-linear-to-b from-[#0a1628]/95 to-[#0d1d35]/95 backdrop-blur-md overflow-hidden lg:static lg:inset-auto lg:z-auto lg:w-80 xl:w-96 lg:shrink-0 lg:from-[#0a1628]/60 lg:to-[#0d1d35]/60"
          >
            <div className="flex-1 min-h-0">
              <ActivityLogPanel
                activities={visibleActivities}
                metadata={lastMetadata}
                embedded={true}
                onClose={onClose}
              />
            </div>

            <div className="border-t border-white/10 px-3 py-3 text-center">
              <p className="text-xs text-white/50">
                Disclaimer: Aika adalah AI dan bukan pengganti profesional medis.
              </p>
              <p className="text-xs text-white/40 mt-1">UGM AICare Team</p>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {!isOpen && (
          <motion.button
            key="aika-panel-tag"
            initial={{ x: 56, opacity: 0, scale: 0.98 }}
            animate={{ x: 0, opacity: 1, scale: 1 }}
            exit={{ x: 56, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', damping: 26, stiffness: 260, mass: 0.8 }}
            type="button"
            onClick={onOpen}
            className={`fixed right-0 top-24 z-50 min-h-11 origin-right rounded-l-2xl border border-r-0 border-white/10 bg-black/40 px-3 py-2.5 text-white/85 backdrop-blur hover:bg-black/55 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
            aria-label="Buka Aika Panel"
          >
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 shrink-0 text-ugm-gold" aria-hidden="true" />
              <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">Aika Panel</span>
            </div>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
});
