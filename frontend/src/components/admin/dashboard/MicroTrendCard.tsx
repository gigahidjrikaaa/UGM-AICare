'use client';

import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

interface MicroTrendPoint {
  date: string;
  value: number;
}

interface MicroTrendCardProps {
  title: string;
  value: string;
  subtitle: string;
  data: MicroTrendPoint[];
  color: 'blue' | 'green' | 'purple' | 'cyan' | 'amber';
  icon?: ReactNode;
}

const colorMap = {
  blue: '#8BB8E8',
  green: '#6EC4A7',
  purple: '#8BB8E8',
  cyan: '#6EC4A7',
  amber: '#FFCA40',
} as const;

function getTrendDirection(values: number[]): 'up' | 'down' | 'flat' {
  if (values.length < 2) return 'flat';
  const previous = values[values.length - 2];
  const current = values[values.length - 1];
  if (current > previous) return 'up';
  if (current < previous) return 'down';
  return 'flat';
}

function calculateDeltaPercent(values: number[]): number {
  if (values.length < 2 || values[values.length - 2] === 0) return 0;
  const previous = values[values.length - 2];
  const current = values[values.length - 1];
  return ((current - previous) / previous) * 100;
}

function MiniTooltip({ active, payload }: { active?: boolean; payload?: Array<{ value: number }> }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-white/15 bg-[#04112E] px-2.5 py-1 text-xs tabular-nums text-[#F8FAFC]">
      {payload[0].value.toFixed(1)}
    </div>
  );
}

export function MicroTrendCard({ title, value, subtitle, data, color, icon }: MicroTrendCardProps) {
  const values = data.map((point) => point.value);
  const direction = getTrendDirection(values);
  const delta = Math.abs(calculateDeltaPercent(values));
  const hasSparkline = data.length > 1;
  const accent = colorMap[color];

  return (
    <article
      className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]"
      aria-label={`${title} metric`}
    >
      <div className={`${hasSparkline ? 'mb-3' : ''} flex items-start justify-between gap-3`}>
        <div className="space-y-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">{title}</p>
          <p className="text-2xl font-semibold tracking-tight tabular-nums text-[#F8FAFC]">{value}</p>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>

        {hasSparkline ? (
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-medium tabular-nums ${
              direction === 'up'
                ? 'border-[#6EC4A7]/30 bg-[#6EC4A7]/12 text-[#6EC4A7]'
                : direction === 'down'
                  ? 'border-[#E88D72]/32 bg-[#E88D72]/13 text-[#E88D72]'
                  : 'border-white/10 bg-white/[0.04] text-slate-300'
            }`}
          >
            <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" aria-hidden="true">
              {direction === 'flat' ? (
                <path d="M2.5 6h7" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
              ) : (
                <path
                  d={direction === 'up' ? 'M6 10V2M6 2L2.5 5.5M6 2l3.5 3.5' : 'M6 2v8M6 10l3.5-3.5M6 10L2.5 6.5'}
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </svg>
            {direction === 'flat' ? 'Stable' : `${delta.toFixed(1)}%`}
          </span>
        ) : (
          icon && (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#071A42]/80 text-slate-200">
              {icon}
            </div>
          )
        )}
      </div>

      {hasSparkline && (
        <div className="relative h-16 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id={`spark-${title.replace(/\s+/g, '-')}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accent} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={accent} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Tooltip content={<MiniTooltip />} cursor={false} />
              <Area
                type="monotone"
                dataKey="value"
                stroke={accent}
                strokeWidth={1.5}
                fill={`url(#spark-${title.replace(/\s+/g, '-')})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
}
