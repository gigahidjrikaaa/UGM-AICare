'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowPathIcon, ArrowUpRightIcon } from '@heroicons/react/24/outline';
import { EASE, Eyebrow, Reveal } from '@/components/admin/dashboard/primitives';
import type { TimeRange } from '@/types/admin/dashboard';

const RANGE_OPTIONS: TimeRange[] = [7, 30, 90];

function GhostPill({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-full px-4 py-2 text-sm font-medium text-white/65 ring-1 ring-white/10 transition-[color,background-color,transform] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-white/[0.06] hover:text-white active:scale-[0.98]"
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
    <Reveal>
      <header className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-3">
          <Eyebrow>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Operations Console
          </Eyebrow>
          <h1 className="max-w-2xl text-4xl font-bold leading-[1.05] tracking-tight text-white md:text-5xl">
            Mental Health
            <span className="block text-white/40">Command Center</span>
          </h1>
          {lastRefreshed && (
            <p className="text-xs tabular-nums tracking-wide text-white/40">
              Synced {lastRefreshed.toLocaleTimeString()} · live via SSE
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onGenerateReport}
            className="group flex items-center gap-2.5 rounded-full bg-[#FFCA40] py-2 pl-5 pr-2 text-sm font-semibold text-[#001D58] transition-[box-shadow,transform] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:shadow-[0_8px_40px_-8px_rgba(255,202,64,0.5)] active:scale-[0.98]"
          >
            Generate IA Report
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/10 transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:-translate-y-[1px] group-hover:translate-x-0.5 group-hover:scale-105">
              <ArrowUpRightIcon className="h-4 w-4" />
            </span>
          </button>

          <GhostPill href="/admin/agent-decisions">Agent Decisions</GhostPill>
          <GhostPill href="/admin/testing">Testing Console</GhostPill>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Refresh dashboard"
            className="flex h-10 w-10 items-center justify-center rounded-full text-white/60 ring-1 ring-white/10 transition-[color,background-color,opacity,transform] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-white/[0.06] hover:text-white active:scale-[0.94] disabled:opacity-50"
          >
            <ArrowPathIcon
              className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
            />
          </button>

          <div className="flex items-center rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10">
            {RANGE_OPTIONS.map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => onTimeRangeChange(range)}
                className={`relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-500 ${
                  timeRange === range
                    ? 'text-[#001D58]'
                    : 'text-white/55 hover:text-white'
                }`}
              >
                {timeRange === range && (
                  <motion.span
                    layoutId="range-pill"
                    transition={{ duration: 0.6, ease: EASE }}
                    className="absolute inset-0 rounded-full bg-[#FFCA40]"
                  />
                )}
                <span className="relative tabular-nums">{range}d</span>
              </button>
            ))}
          </div>
        </div>
      </header>
    </Reveal>
  );
}
