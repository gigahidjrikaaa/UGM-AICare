/**
 * Activity Log Panel Component
 *
 * Floating or embedded panel with vertical tabs:
 * - Activity timeline
 * - Technical details (metadata)
 */

'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ChevronRight,
  Cpu,
  Info,
  Maximize2,
  Minimize2,
  X,
  Zap,
} from 'lucide-react';

import type { ActivityLog } from '@/types/activity';
import type { AikaMetadata } from '@/hooks/useAika';
import type { InterventionPlanListResponse } from '@/services/interventionPlanApi';
import { MetadataDisplay } from '@/components/features/aika/AikaComponents';
import { AgentActivityIndicator } from '@/components/features/aika/AgentActivityIndicator';
import {
  FOCUS_RING,
  SANCTUARY_EASING,
  SANCTUARY_MOTION,
} from '@/lib/designSystem';
import { ActivityLogItem, TabButton } from './activityPanel/ActivityLogItem';

export type ViewMode = 'expanded' | 'compact' | 'minimized';

type TabKey = 'activity' | 'details';

export interface ActivityLogPanelProps {
  activities: ActivityLog[];
  metadata: AikaMetadata | null;
  interventionPlans?: InterventionPlanListResponse | null;
  interventionPlansLoading?: boolean;
  interventionPlansError?: Error | null;
  onRefreshInterventionPlans?: () => void;

  /** Render as an in-layout sidebar (not a fixed floating panel) */
  embedded?: boolean;

  /** Whether the panel is visible at all (controls permanent display) */
  alwaysVisible?: boolean;
  /** Legacy prop - if true AND alwaysVisible is false, shows the panel */
  isOpen?: boolean;
  onClose?: () => void;

  onViewModeChange?: (mode: ViewMode) => void;
}

interface ActivityIndicatorProps {
  activeAgents: string[];
  latestActivity?: ActivityLog;
  className?: string;
}

export function ActivityIndicator({
  activeAgents,
  latestActivity: _latestActivity,
  className,
}: ActivityIndicatorProps) {
  void _latestActivity;
  return <AgentActivityIndicator activeAgents={activeAgents} className={className ?? ''} />;
}

export function ActivityLogPanel({
  activities,
  metadata,
  embedded = false,
  alwaysVisible = false,
  isOpen = false,
  onClose,
  onViewModeChange,
}: ActivityLogPanelProps) {
  const [viewModeInternal, setViewModeInternal] = useState<ViewMode>(() =>
    embedded ? 'compact' : 'minimized',
  );
  const [activeTab, setActiveTab] = useState<TabKey>('activity');

  const setViewMode = (mode: ViewMode) => {
    setViewModeInternal(mode);
    onViewModeChange?.(mode);
  };

  const viewMode = viewModeInternal;
  const shouldShow = embedded ? true : alwaysVisible || isOpen;

  const orderedActivities = useMemo(() => [...activities].reverse(), [activities]);

  const getWidth = () => {
    switch (viewMode) {
      case 'minimized':
        return 'w-16';
      case 'compact':
        return 'w-80';
      case 'expanded':
        return 'w-96 xl:w-105';
      default:
        return 'w-80';
    }
  };

  const toggleViewMode = () => {
    if (viewMode === 'minimized') setViewMode('compact');
    else if (viewMode === 'compact') setViewMode('expanded');
    else setViewMode('compact');
  };

  const handleClose = () => {
    if (alwaysVisible) {
      setViewMode('minimized');
      return;
    }
    onClose?.();
  };

  const iconBtnClass = `flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING} [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.06] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white`;

  return (
    <AnimatePresence>
      {shouldShow && (
        <>
          {!embedded && viewMode === 'expanded' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: SANCTUARY_EASING }}
              className="fixed inset-0 z-69 bg-[#021029]/60 lg:hidden"
              onClick={() => setViewMode('compact')}
              aria-hidden="true"
            />
          )}

          <motion.aside
            layout
            initial={{ x: -32, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -32, opacity: 0 }}
            transition={{ duration: 0.22, ease: SANCTUARY_EASING }}
            className={
              embedded
                ? 'relative flex h-full w-full flex-col overflow-hidden bg-transparent'
                : `fixed left-4 top-24 bottom-24 z-70 flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#04112E]/95 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.75)] ${getWidth()} ${SANCTUARY_MOTION.surface}`
            }
          >
            {viewMode === 'minimized' ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2, ease: SANCTUARY_EASING }}
                className="flex h-full flex-col items-center justify-center gap-4 p-2"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('compact')}
                  className={`flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-[#071A42] text-slate-200 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING} [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white`}
                  title="Buka Panel"
                  aria-label="Buka Panel"
                >
                  <Activity className="h-5 w-5 text-[#FFCA40]" aria-hidden="true" />
                </button>

                {orderedActivities.length > 0 && (
                  <div className="flex flex-col items-center gap-1">
                    <span className="font-mono text-xs font-semibold tabular-nums text-slate-200">
                      {orderedActivities.length}
                    </span>
                    <span className="text-[10px] text-slate-400">Logs</span>
                  </div>
                )}

                {!alwaysVisible && (
                  <button
                    type="button"
                    onClick={handleClose}
                    className={`mt-auto ${iconBtnClass}`}
                    title="Tutup"
                    aria-label="Tutup"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </motion.div>
            ) : (
              <>
                <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#021029]/60 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#071A42]">
                      <Activity className="h-4 w-4 text-[#FFCA40]" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-xs font-semibold text-[#F8FAFC]">Panel Aika</h2>
                      <p className="font-mono text-[10px] tabular-nums text-slate-400">
                        {orderedActivities.length} aktivitas
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {!embedded && (
                      <button
                        type="button"
                        onClick={toggleViewMode}
                        className={iconBtnClass}
                        title={viewMode === 'expanded' ? 'Kompak' : 'Perbesar'}
                        aria-label={viewMode === 'expanded' ? 'Kompak' : 'Perbesar'}
                      >
                        {viewMode === 'expanded' ? (
                          <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    )}
                    {!embedded && (
                      <button
                        type="button"
                        onClick={() => setViewMode('minimized')}
                        className={iconBtnClass}
                        title="Sembunyikan"
                        aria-label="Sembunyikan"
                      >
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    {onClose && (
                      <button
                        type="button"
                        onClick={onClose}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING} [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/15 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F7C6B6]`}
                        title="Tutup"
                        aria-label="Tutup"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex h-full min-h-0">
                  <div className="flex w-14 shrink-0 flex-col items-center gap-2 border-r border-white/10 bg-[#021029]/45 py-3">
                    <TabButton
                      active={activeTab === 'activity'}
                      onClick={() => setActiveTab('activity')}
                      title="Aktivitas"
                      icon={Zap}
                    />
                    <TabButton
                      active={activeTab === 'details'}
                      onClick={() => setActiveTab('details')}
                      title="Detail teknis"
                      icon={Cpu}
                    />
                  </div>

                  <div className="min-w-0 flex-1 overflow-hidden">
                    <div className="h-full space-y-2.5 overflow-y-auto px-3 py-3 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                      {activeTab === 'activity' && (
                        <>
                          {orderedActivities.length === 0 ? (
                            <div className="flex items-center gap-2 rounded-xl bg-[#04112E]/60 px-3 py-3 text-xs text-slate-400">
                              <Info className="h-4 w-4 shrink-0 text-[#8BB8E8]" aria-hidden="true" />
                              Belum ada aktivitas.
                            </div>
                          ) : (
                            orderedActivities.map((activity, idx) => (
                              <ActivityLogItem
                                key={`${activity.timestamp}-${activity.activity_type}-${idx}`}
                                activity={activity}
                                isLatest={idx === 0}
                              />
                            ))
                          )}
                        </>
                      )}

                      {activeTab === 'details' && (
                        <>
                          {!metadata ? (
                            <div className="flex items-center gap-2 rounded-xl bg-[#04112E]/60 px-3 py-3 text-xs text-slate-400">
                              <Info className="h-4 w-4 shrink-0 text-[#8BB8E8]" aria-hidden="true" />
                              Belum ada metadata.
                            </div>
                          ) : (
                            <MetadataDisplay metadata={metadata} />
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
