'use client';

import { ExclamationTriangleIcon, FireIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';
import type { AlertItem } from '@/types/admin/dashboard';

interface AlertsFeedProps {
  alerts: AlertItem[];
  maxItems?: number;
}

const severityConfig = {
  critical: {
    icon: FireIcon,
    chip: 'border-[#E88D72]/40 bg-[#E88D72]/15 text-[#F7C6B6]',
    labelClass: 'text-[#E88D72]',
    label: 'Critical',
    dot: 'bg-[#E88D72]',
  },
  high: {
    icon: ExclamationTriangleIcon,
    chip: 'border-[#E88D72]/30 bg-[#E88D72]/12 text-[#E88D72]',
    labelClass: 'text-[#E88D72]',
    label: 'High',
    dot: 'bg-[#E88D72]/80',
  },
  medium: {
    icon: ExclamationTriangleIcon,
    chip: 'border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]',
    labelClass: 'text-[#FFCA40]',
    label: 'Medium',
    dot: 'bg-[#FFCA40]',
  },
};

export function AlertsFeed({ alerts, maxItems = 10 }: AlertsFeedProps) {
  const displayAlerts = alerts.slice(0, maxItems);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/10 px-5 sm:px-6 py-4">
        <div className="flex items-center gap-2.5">
          <h3 className="text-sm font-semibold tracking-tight text-[#F8FAFC]">Critical Alerts</h3>
          {alerts.length > 0 && (
            <span className="h-2 w-2 rounded-full bg-[#E88D72]" aria-hidden="true" />
          )}
        </div>
        <span className="rounded-lg border border-white/10 bg-[#071A42]/80 px-2.5 py-1 text-[11px] font-medium tabular-nums text-slate-300">
          {alerts.length} active
        </span>
      </div>

      <div className="flex-1 divide-y divide-white/10">
        {displayAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#6EC4A7]/30 bg-[#6EC4A7]/12 text-[#6EC4A7]">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-sm text-slate-200">No active critical alerts</p>
            <p className="text-xs text-slate-400">All systems running smoothly</p>
          </div>
        ) : (
          displayAlerts.map((alert) => {
            const config =
              severityConfig[alert.severity as keyof typeof severityConfig] ||
              severityConfig.medium;
            const Icon = config.icon;
            const timeAgo = getTimeAgo(new Date(alert.created_at));

            return (
              <Link
                key={alert.case_id}
                href={`/admin/cases?case_id=${alert.case_id}`}
                className={`group flex items-start gap-3.5 px-5 sm:px-6 py-4 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.03] ${SANCTUARY_MOTION.control} ${FOCUS_RING}`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${config.chip}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-start justify-between gap-4">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} aria-hidden="true" />
                        <span className={`text-[11px] font-medium uppercase tracking-wider ${config.labelClass}`}>
                          {config.label}
                        </span>
                        <span className="text-xs tabular-nums text-slate-400">{timeAgo}</span>
                      </div>
                      {alert.summary && (
                        <p className="line-clamp-2 text-sm leading-snug text-slate-200">
                          {alert.summary}
                        </p>
                      )}
                    </div>

                    <span className="shrink-0 text-xs font-medium text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[#FFD770]">
                      View
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center gap-2 text-xs tabular-nums text-slate-400">
                    <span>Case #{alert.case_id.slice(0, 8)}</span>
                    {alert.session_id && (
                      <>
                        <span className="h-0.5 w-0.5 rounded-full bg-white/25" aria-hidden="true" />
                        <span>Session {alert.session_id.slice(0, 8)}</span>
                      </>
                    )}
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </div>

      {alerts.length > maxItems && (
        <div className="border-t border-white/10 px-5 sm:px-6 py-3">
          <Link
            href="/admin/cases?filter=critical"
            className={`inline-flex items-center gap-1.5 rounded text-xs font-medium text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFCA40] ${SANCTUARY_MOTION.control} ${FOCUS_RING}`}
          >
            View all {alerts.length} alerts
          </Link>
        </div>
      )}
    </div>
  );
}

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}
