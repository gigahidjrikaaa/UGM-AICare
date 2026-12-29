/**
 * Floating Panel component for TCA-generated intervention plans.
 * Collapses into a compact floating pill on mobile and a slim rail on desktop.
 */

'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronRight,
  RefreshCw,
  X,
  ListChecks,
  Minimize2,
  Maximize2,
} from 'lucide-react';
import { useInterventionPlans } from '@/hooks/useInterventionPlans';
import { PlanCard } from '@/components/resources/PlanCard';
import {
  FOCUS_RING,
  SANCTUARY_EASING,
  SANCTUARY_MOTION,
} from '@/lib/designSystem';
import { AIKA_SIDEBAR_EVENT } from '@/app/(main)/aika/components/AikaSidebarPanel';
import {
  InterventionPlansEmpty,
  InterventionPlansError,
  InterventionPlansLoading,
} from './InterventionPlansStates';

export type PanelViewMode = 'expanded' | 'compact' | 'minimized';

interface InterventionPlansSidebarProps {
  alwaysVisible?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
  onViewModeChange?: (mode: PanelViewMode) => void;
}

const subscribeAikaSidebar = (onStoreChange: () => void) => {
  window.addEventListener(AIKA_SIDEBAR_EVENT, onStoreChange);
  return () => {
    window.removeEventListener(AIKA_SIDEBAR_EVENT, onStoreChange);
  };
};
const getAikaSidebarSnapshot = () =>
  Boolean(document.querySelector('[data-aika-sidebar="open"]'));
const getAikaSidebarServerSnapshot = () => false;

export const InterventionPlansSidebar: React.FC<InterventionPlansSidebarProps> = ({
  alwaysVisible = false,
  isOpen = false,
  onClose,
  onViewModeChange,
}) => {
  const { data, isLoading, error, refetch } = useInterventionPlans(true);
  const [viewModeInternal, setViewModeInternal] = useState<PanelViewMode>('minimized');
  const isAikaSidebarOpen = useSyncExternalStore(
    subscribeAikaSidebar,
    getAikaSidebarSnapshot,
    getAikaSidebarServerSnapshot,
  );

  const setViewMode = (mode: PanelViewMode) => {
    setViewModeInternal(mode);
    onViewModeChange?.(mode);
  };
  const viewMode = viewModeInternal;

  const activePlans = data?.plans || [];
  const totalPlans = data?.total || 0;
  const shouldShow = alwaysVisible || isOpen;

  const toggleViewMode = () => {
    if (viewMode === 'minimized') setViewMode('compact');
    else if (viewMode === 'compact') setViewMode('expanded');
    else setViewMode('compact');
  };

  const handleClose = () => {
    if (alwaysVisible) setViewMode('minimized');
    else onClose?.();
  };

  const overallProgress =
    activePlans.length > 0
      ? Math.round(
          activePlans.reduce(
            (sum, p) => sum + (p.completion_tracking?.completion_percentage || 0),
            0,
          ) / activePlans.length,
        )
      : 0;

  const getWidth = () => {
    switch (viewMode) {
      case 'minimized':
        return 'w-auto lg:w-16';
      case 'compact':
        return 'w-[min(20rem,calc(100vw-2rem))]';
      case 'expanded':
        return 'w-[min(26.25rem,calc(100vw-2rem))] lg:w-[420px]';
      default:
        return 'w-[min(20rem,calc(100vw-2rem))]';
    }
  };

  const rightOffsetClass = isAikaSidebarOpen
    ? 'right-3 sm:right-4 lg:right-[21rem] xl:right-[25rem]'
    : 'right-3 sm:right-4';

  const positionClass =
    viewMode === 'minimized'
      ? `${rightOffsetClass} bottom-[7.25rem] top-auto h-auto rounded-full lg:top-40 lg:bottom-24 lg:rounded-2xl`
      : `${rightOffsetClass} top-24 bottom-24 lg:top-40 rounded-2xl`;

  const headerBtnClass = `flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING} [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.06] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white disabled:opacity-50`;

  return (
    <AnimatePresence>
      {shouldShow && (
        <>
          {viewMode === 'expanded' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: SANCTUARY_EASING }}
              className="fixed inset-0 z-59 bg-[#021029]/65 lg:hidden"
              onClick={() => setViewMode('compact')}
              aria-hidden="true"
            />
          )}

          <motion.aside
            layout
            initial={{ x: 32, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 32, opacity: 0 }}
            transition={{ duration: 0.22, ease: SANCTUARY_EASING }}
            className={`fixed ${positionClass} ${getWidth()} z-60 flex flex-col overflow-hidden border border-white/10 bg-[#04112E]/95 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.8)] ${SANCTUARY_MOTION.surface}`}
          >
            {viewMode === 'minimized' ? (
              <div className="flex flex-row items-center justify-center gap-2.5 px-2.5 py-1.5 lg:h-full lg:flex-col lg:gap-4 lg:p-2">
                <button
                  type="button"
                  onClick={() => setViewMode('compact')}
                  aria-label="Buka Rencana Intervensi"
                  className={`flex h-10 w-10 items-center justify-center rounded-full border border-[#FFCA40]/30 bg-[#FFCA40]/12 lg:h-11 lg:w-11 lg:rounded-xl [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFCA40]/20 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
                  title="Buka Rencana Intervensi"
                >
                  <ListChecks className="h-4 w-4 text-[#FFCA40] lg:h-5 lg:w-5" aria-hidden="true" />
                </button>

                {totalPlans > 0 && (
                  <div className="flex flex-row items-center gap-1 pr-1 lg:flex-col lg:pr-0">
                    <span className="font-mono text-xs font-bold tabular-nums text-[#FFCA40]">
                      {totalPlans}
                    </span>
                    <span className="text-[11px] text-slate-300 lg:text-[10px]">Aktif</span>
                  </div>
                )}

                {totalPlans > 0 && (
                  <div className="relative hidden h-10 w-10 lg:block">
                    <svg className="h-10 w-10 -rotate-90" viewBox="0 0 40 40">
                      <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" fill="none" className="text-white/10" />
                      <circle
                        cx="20"
                        cy="20"
                        r="16"
                        stroke="currentColor"
                        strokeWidth="3"
                        fill="none"
                        pathLength={100}
                        strokeDasharray={`${overallProgress} 100`}
                        strokeLinecap="round"
                        className="text-[#6EC4A7]"
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] font-semibold tabular-nums text-slate-300">
                      {overallProgress}%
                    </span>
                  </div>
                )}

                {!alwaysVisible && (
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Tutup"
                    className={`mt-auto ${headerBtnClass}`}
                    title="Tutup"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#021029]/65 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#FFCA40]/25 bg-[#FFCA40]/12">
                      <ListChecks className="h-4 w-4 text-[#FFCA40]" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-xs font-semibold text-[#F8FAFC]">
                        Rencana Intervensi
                      </h2>
                      <p className="font-mono text-[10px] tabular-nums text-slate-400">
                        {totalPlans} rencana aktif
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => refetch()}
                      disabled={isLoading}
                      aria-label="Muat ulang rencana intervensi"
                      className={headerBtnClass}
                      title="Muat ulang"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin motion-reduce:animate-none' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={toggleViewMode}
                      aria-label={viewMode === 'expanded' ? 'Kompak' : 'Perbesar'}
                      className={headerBtnClass}
                      title={viewMode === 'expanded' ? 'Kompak' : 'Perbesar'}
                    >
                      {viewMode === 'expanded' ? (
                        <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('minimized')}
                      aria-label="Sembunyikan"
                      className={headerBtnClass}
                      title="Sembunyikan"
                    >
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    {!alwaysVisible && (
                      <button
                        type="button"
                        onClick={handleClose}
                        aria-label="Tutup"
                        className={`flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/15 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F7C6B6] ${SANCTUARY_MOTION.control} ${FOCUS_RING}`}
                        title="Tutup"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {totalPlans > 0 && viewMode === 'compact' && (
                  <div className="border-b border-white/10 bg-[#021029]/45 px-4 py-2.5">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">Progres Keseluruhan</span>
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-[#6EC4A7]">
                        {overallProgress}%
                      </span>
                    </div>
                    <div
                      className="h-1 w-full overflow-hidden rounded-full bg-white/10"
                      role="progressbar"
                      aria-valuenow={overallProgress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Progres keseluruhan rencana intervensi"
                    >
                      <div
                        style={{ transform: `scaleX(${overallProgress / 100})` }}
                        className="h-full w-full origin-left rounded-full bg-[#6EC4A7] transition-transform duration-350 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
                      />
                    </div>
                  </div>
                )}

                <div className="flex-1 space-y-2.5 overflow-y-auto px-3 py-3 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                  {isLoading && <InterventionPlansLoading />}
                  {error && !isLoading && (
                    <InterventionPlansError message={error.message} onRetry={() => refetch()} />
                  )}
                  {!isLoading && !error && activePlans.length === 0 && <InterventionPlansEmpty />}
                  {!isLoading && !error && activePlans.length > 0 && (
                    <div className="space-y-2.5">
                      <AnimatePresence mode="popLayout">
                        {activePlans.map((plan, index) => (
                          <motion.div
                            key={plan.id}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            transition={{
                              duration: 0.18,
                              delay: index * 0.04,
                              ease: SANCTUARY_EASING,
                            }}
                          >
                            <PlanCard
                              plan={plan}
                              onUpdate={() => refetch()}
                              compact={viewMode === 'compact'}
                            />
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}
                </div>

                {totalPlans > 0 && viewMode === 'compact' && (
                  <div className="border-t border-white/10 bg-[#021029]/45 px-3 py-2">
                    <p className="text-center text-[10px] text-slate-400">
                      Klik <Maximize2 className="mx-0.5 inline h-3 w-3" aria-hidden="true" /> untuk detail lengkap
                    </p>
                  </div>
                )}
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
