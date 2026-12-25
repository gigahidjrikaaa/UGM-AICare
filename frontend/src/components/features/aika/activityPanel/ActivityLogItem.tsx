'use client';

import React, { useState } from 'react';
import { Clock } from 'lucide-react';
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
      className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
        active ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/70 hover:bg-white/5'
      }`}
      title={title}
      aria-pressed={active}
    >
      <Icon className="w-4 h-4" />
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
  const badgeClass = AGENT_COLORS[activity.agent] ?? 'bg-white/5 text-white/60 border-white/10';
  const hasDetails = Boolean(activity.details && Object.keys(activity.details).length > 0);

  return (
    <div
      className={`rounded-xl border ${
        isLatest ? 'border-ugm-gold/30 bg-ugm-gold/5' : 'border-white/10 bg-white/3'
      } overflow-hidden`}
    >
      <button
        type="button"
        className="w-full text-left px-3 py-2.5 flex items-start gap-2 hover:bg-white/3 transition-colors"
        onClick={() => {
          if (hasDetails) setExpanded((v) => !v);
        }}
        aria-expanded={hasDetails ? expanded : undefined}
      >
        <div className={`mt-0.5 ${config.color}`}>
          <Icon className="w-4 h-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`shrink-0 px-2 py-0.5 rounded-full border text-[10px] font-medium ${badgeClass}`}
            >
              {activity.agent}
            </span>
            <span className="text-[10px] text-white/40 truncate">
              {formatTime(activity.timestamp)}
            </span>
            {activity.duration_ms !== undefined && (
              <span className="ml-auto shrink-0 text-[10px] text-white/40 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatDuration(activity.duration_ms)}
              </span>
            )}
          </div>
          <div className="mt-1 text-xs text-white/80 leading-snug wrap-break-word">
            {activity.message}
          </div>
          {hasDetails && (
            <div className="mt-1 text-[10px] text-white/40">
              {expanded ? 'Click to hide details' : 'Click to view details'}
            </div>
          )}
        </div>
      </button>

      {hasDetails && expanded && (
        <div className="px-3 pb-3">
          <pre className="text-[10px] text-white/60 bg-black/20 border border-white/10 rounded-lg p-2 overflow-x-auto">
            {safeJson(activity.details)}
          </pre>
        </div>
      )}
    </div>
  );
});
