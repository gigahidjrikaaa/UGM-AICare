'use client';

import React, { useState } from 'react';
import { Clock } from 'lucide-react';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';
import type { ActivityLog } from '@/types/activity';
import {
  AGENT_COLORS,
  EVENT_CONFIG,
  formatDuration,
  formatTime,
  safeJson,
} from './constants';

export const TabButton = React.memo(function TabButton({
  active,
  onClick,
  title,
  icon: Icon,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  icon: React.ElementType;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING} ${
        active
          ? 'border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]'
          : 'border-transparent text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white'
      }`}
      title={title}
      aria-label={title}
      aria-pressed={active}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  );
});

export const ActivityLogItem = React.memo(function ActivityLogItem({
  activity,
  isLatest,
}: {
  activity: ActivityLog;
  isLatest: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const config = EVENT_CONFIG[activity.activity_type] ?? EVENT_CONFIG.info;
  const Icon = config.icon;
  const badgeClass =
    AGENT_COLORS[activity.agent] ?? 'border-white/10 bg-white/[0.04] text-slate-300';
  const hasDetails = Boolean(activity.details && Object.keys(activity.details).length > 0);

  return (
    <div
      className={`overflow-hidden rounded-xl border ${
        isLatest
          ? 'border-[#FFCA40]/30 bg-[#FFCA40]/[0.06]'
          : 'border-white/10 bg-[#04112E]/80'
      }`}
    >
      <button
        type="button"
        className={`flex w-full items-start gap-2.5 px-3 py-2.5 text-left ${SANCTUARY_MOTION.control} ${FOCUS_RING} [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.04]`}
        onClick={() => {
          if (hasDetails) setExpanded((v) => !v);
        }}
        aria-expanded={hasDetails ? expanded : undefined}
      >
        <div className={`mt-0.5 shrink-0 ${config.color}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-medium ${badgeClass}`}
            >
              {activity.agent}
            </span>
            <span className="truncate font-mono text-[10px] tabular-nums text-slate-400">
              {formatTime(activity.timestamp)}
            </span>
            {activity.duration_ms !== undefined && (
              <span className="ml-auto flex shrink-0 items-center gap-1 font-mono text-[10px] tabular-nums text-slate-400">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {formatDuration(activity.duration_ms)}
              </span>
            )}
          </div>
          <div className="mt-1 wrap-break-word text-xs leading-relaxed text-slate-200">
            {activity.message}
          </div>
          {hasDetails && (
            <div className="mt-1 text-[10px] text-slate-400">
              {expanded ? 'Sembunyikan detail' : 'Lihat detail'}
            </div>
          )}
        </div>
      </button>

      {hasDetails && expanded && (
        <div className="px-3 pb-3">
          <pre className="overflow-x-auto rounded-lg border border-white/10 bg-[#021029] p-2.5 font-mono text-[10px] text-slate-300">
            {safeJson(activity.details)}
          </pre>
        </div>
      )}
    </div>
  );
});
