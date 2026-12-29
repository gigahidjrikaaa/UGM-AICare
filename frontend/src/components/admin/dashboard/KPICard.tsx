'use client';

import { memo } from 'react';
import { Bezel } from './primitives';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    direction: 'up' | 'down';
    value: number;
    label?: string;
  };
  icon?: React.ReactNode;
  severity?: 'critical' | 'warning' | 'success' | 'info';
}

const severityShell = {
  critical: 'border-[#E88D72]/35',
  warning: 'border-[#FFCA40]/30',
  success: 'border-[#6EC4A7]/30',
  info: 'border-white/10',
};

const severityValue = {
  critical: 'text-[#E88D72]',
  warning: 'text-[#FFCA40]',
  success: 'text-[#6EC4A7]',
  info: 'text-[#F8FAFC]',
};

const severityChip = {
  critical: 'border-[#E88D72]/35 bg-[#E88D72]/13 text-[#E88D72]',
  warning: 'border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]',
  success: 'border-[#6EC4A7]/30 bg-[#6EC4A7]/12 text-[#6EC4A7]',
  info: 'border-[#8BB8E8]/28 bg-[#8BB8E8]/12 text-[#8BB8E8]',
};

export const KPICard = memo(function KPICard({
  title,
  value,
  subtitle,
  trend,
  icon,
  severity = 'info',
}: KPICardProps) {
  return (
    <Bezel shellClassName={severityShell[severity]} className="h-full">
      <div className="flex h-full flex-col justify-between p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              {title}
            </div>
            <div className={`text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums ${severityValue[severity]}`}>
              {value}
            </div>
          </div>

          {icon && (
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${severityChip[severity]}`}
            >
              {icon}
            </div>
          )}
        </div>

        {(subtitle || trend) && (
          <div className="mt-5 flex items-center justify-between gap-3 text-xs">
            {subtitle && <span className="text-slate-400">{subtitle}</span>}

            {trend && (
              <span
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-medium tabular-nums ${
                  trend.direction === 'up'
                    ? 'border-[#6EC4A7]/30 bg-[#6EC4A7]/12 text-[#6EC4A7]'
                    : 'border-[#E88D72]/32 bg-[#E88D72]/13 text-[#E88D72]'
                }`}
              >
                <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" aria-hidden="true">
                  <path
                    d={
                      trend.direction === 'up'
                        ? 'M6 10V2M6 2L2.5 5.5M6 2l3.5 3.5'
                        : 'M6 2v8M6 10l3.5-3.5M6 10L2.5 6.5'
                    }
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {trend.value.toFixed(1)}
                {trend.label || '%'}
              </span>
            )}
          </div>
        )}
      </div>
    </Bezel>
  );
});
