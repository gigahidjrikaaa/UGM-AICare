'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowPathIcon, ArrowUpRightIcon } from '@heroicons/react/24/outline';
import { Eyebrow } from '@/components/admin/dashboard/primitives';
import { FOCUS_RING, SANCTUARY_EASING, SANCTUARY_MOTION } from '@/lib/designSystem';
import type { TimeRange } from '@/types/admin/dashboard';

const RANGE_OPTIONS: TimeRange[] = [7, 30, 90];

function GhostPill({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={`min-h-10 inline-flex items-center rounded-xl border border-white/15 bg-transparent px-4 py-2 text-sm font-medium text-slate-200 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
    >
      {children}
    </Link>
  );
}

interface DashboardHeaderProps {
  lastRefreshed: Date | null;
  refreshing: boolean;
  timeRange: TimeRange;
  onGenerateReport: () => void;
  onRefresh: () => void;
  onTimeRangeChange: (range: TimeRange) => void;
}

export function DashboardHeader({
  lastRefreshed,
  refreshing,
  timeRange,
  onGenerateReport,
  onRefresh,
  onTimeRangeChange,
}: DashboardHeaderProps) {
  return (
    <header className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
      <div className="space-y-2.5">
        <Eyebrow>
          <span className="h-1.5 w-1.5 rounded-full bg-[#6EC4A7]" aria-hidden="true" />
          Operations Console
        </Eyebrow>
        <h1 className="max-w-2xl text-3xl sm:text-4xl font-semibold leading-tight tracking-tight text-[#F8FAFC]">
          Mental Health Command Center
        </h1>
        {lastRefreshed && (
          <p className="text-xs tabular-nums text-slate-400">
            Synced {lastRefreshed.toLocaleTimeString()} · live via SSE
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onGenerateReport}
          className={`min-h-10 inline-flex items-center gap-2 rounded-xl bg-[#FFCA40] px-4 py-2 text-sm font-semibold text-[#000B1F] shadow-[0_8px_24px_-12px_rgba(255,202,64,0.55)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
        >
          Generate IA Report
          <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
        </button>

        <GhostPill href="/admin/agent-decisions">Agent Decisions</GhostPill>
        <GhostPill href="/admin/testing">Testing Console</GhostPill>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Refresh dashboard"
          className={`flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] disabled:opacity-50 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
        >
          <ArrowPathIcon
            className={`h-4 w-4 ${refreshing ? 'animate-spin motion-reduce:animate-none' : ''}`}
            aria-hidden="true"
          />
        </button>

        <div className="flex items-center rounded-xl border border-white/10 bg-[#071A42]/90 p-1">
          {RANGE_OPTIONS.map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => onTimeRangeChange(range)}
              className={`relative rounded-lg px-3.5 py-1.5 text-sm font-medium ${SANCTUARY_MOTION.control} ${FOCUS_RING} ${
                timeRange === range
                  ? 'text-[#000B1F]'
                  : 'text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC]'
              }`}
            >
              {timeRange === range && (
                <motion.span
                  layoutId="range-pill"
                  transition={{ duration: 0.2, ease: SANCTUARY_EASING }}
                  className="absolute inset-0 rounded-lg bg-[#FFCA40]"
                />
              )}
              <span className="relative tabular-nums">{range}d</span>
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
