'use client';

import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity } from 'lucide-react';
import { ActivityLogPanel } from '@/components/features/aika/ActivityLogPanel';
import type { ActivityLog } from '@/types/activity';
import type { AikaMetadata } from '@/hooks/useAika';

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

  return (
    <>
      <AnimatePresence initial={false} mode="popLayout">
        {isOpen && (
          <motion.aside
            key="aika-sidebar"
            layout
            initial={{ opacity: 0, x: 120, scaleX: 0.98 }}
            animate={{ opacity: 1, x: 0, scaleX: 1 }}
            exit={{ opacity: 0, x: 140, scaleX: 0.98 }}
            transition={{ type: 'spring', damping: 26, stiffness: 260, mass: 0.8 }}
            className="hidden lg:flex w-80 xl:w-96 shrink-0 flex-col origin-right border-l border-white/10 bg-linear-to-b from-[#0a1628]/60 to-[#0d1d35]/60 backdrop-blur-md overflow-hidden"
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

      <div className="hidden lg:block">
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
              className="fixed right-0 top-1/2 z-70 -translate-y-1/2 origin-right rounded-l-2xl border border-r-0 border-white/10 bg-black/20 px-3 py-3 text-white/80 backdrop-blur hover:bg-black/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ugm-gold/50"
              aria-label="Buka Aika Panel"
            >
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-ugm-gold" />
                <span className="text-xs font-semibold">Aika Panel</span>
              </div>
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </>
  );
});
