/**
 * Activity Log Panel Component
 *
 * Floating left panel with vertical tabs:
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
    embedded ? 'compact' : 'minimized'
  );
  const [activeTab, setActiveTab] = useState<TabKey>('activity');

  const setViewMode = (mode: ViewMode) => {
    setViewModeInternal(mode);
    onViewModeChange?.(mode);
  };

  const viewMode = viewModeInternal;
  const shouldShow = embedded ? true : alwaysVisible || isOpen;

  const orderedActivities = useMemo(() => {
    return [...activities].reverse();
  }, [activities]);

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

  return (
    <AnimatePresence>
      {shouldShow && (
        <>
          {!embedded && viewMode === 'expanded' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/30 backdrop-blur-[2px] z-69 lg:hidden"
              onClick={() => setViewMode('compact')}
              aria-hidden="true"
            />
          )}

          <motion.aside
            layout
            initial={{ x: -100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -100, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={
              embedded
                ? 'relative w-full h-full flex flex-col overflow-hidden'
                : `fixed left-4 top-24 bottom-24 ${getWidth()} bg-linear-to-b from-[#0a1628]/95 to-[#0d1d35]/95 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl shadow-black/30 z-70 flex flex-col overflow-hidden transition-[color,background-color,border-color,opacity,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]`
            }
          >
            {viewMode === 'minimized' ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center h-full gap-4 p-2"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('compact')}
                  className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors group"
                  title="Buka Panel"
                >
                  <Activity className="w-5 h-5 text-white/70 group-hover:scale-110 transition-transform" />
                </button>

                {orderedActivities.length > 0 && (
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-xs font-bold text-white/70">
                      {orderedActivities.length}
                    </span>
                    <span className="text-[9px] text-white/40">Logs</span>
                  </div>
                )}

                {!alwaysVisible && (
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white/30 hover:text-white/60 hover:bg-white/5 transition-colors mt-auto"
                    title="Tutup"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </motion.div>
            ) : (
              <>
                <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-white/2 shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                      <Activity className="w-4 h-4 text-white/70" />
                    </div>
                    <div>
                      <h2 className="text-xs font-semibold text-white">Aika Panel</h2>
                      <p className="text-[10px] text-white/40">
                        {orderedActivities.length} aktivitas
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {!embedded && (
                      <button
                        type="button"
                        onClick={toggleViewMode}
                        className="p-1.5 rounded-lg text-white/40 hover:text-white/60 hover:bg-white/5 transition-colors"
                        title={viewMode === 'expanded' ? 'Kompak' : 'Perbesar'}
                      >
                        {viewMode === 'expanded' ? (
                          <Minimize2 className="h-3 w-3" />
                        ) : (
                          <Maximize2 className="h-3 w-3" />
                        )}
                      </button>
                    )}
                    {!embedded && (
                      <button
                        type="button"
                        onClick={() => setViewMode('minimized')}
                        className="p-1.5 rounded-lg text-white/40 hover:text-white/60 hover:bg-white/5 transition-colors"
                        title="Sembunyikan"
                      >
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    )}
                    {onClose && (
                      <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-white/40 hover:text-red-400/60 hover:bg-red-500/5 transition-colors"
                        title="Tutup"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex h-full min-h-0">
                  <div className="w-14 shrink-0 border-r border-white/10 bg-white/2 flex flex-col items-center gap-2 py-3">
                    <TabButton
                      active={activeTab === 'activity'}
                      onClick={() => setActiveTab('activity')}
                      title="Activity"
                      icon={Zap}
                    />
                    <TabButton
                      active={activeTab === 'details'}
                      onClick={() => setActiveTab('details')}
                      title="Details"
                      icon={Cpu}
                    />
                  </div>

                  <div className="flex-1 min-w-0 overflow-hidden">
                    <div className="h-full overflow-y-auto px-3 py-3 space-y-2.5 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                      {activeTab === 'activity' && (
                        <>
                          {orderedActivities.length === 0 ? (
                            <div className="text-xs text-white/50 flex items-center gap-2">
                              <Info className="w-4 h-4" />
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
                            <div className="text-xs text-white/50 flex items-center gap-2">
                              <Info className="w-4 h-4" />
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
