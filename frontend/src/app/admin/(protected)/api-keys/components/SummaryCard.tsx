'use client';

import { memo, type ReactNode } from 'react';
import clsx from 'clsx';

export const SummaryCard = memo(function SummaryCard({
  icon,
  label,
  value,
  sub,
  accent = false,
  progress,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
  progress?: number;
}) {
  return (
    <div
      className={clsx(
        'rounded-xl border p-5 backdrop-blur transition-colors',
        accent
          ? 'border-[#FFCA40]/30 bg-[#FFCA40]/5'
          : 'border-white/10 bg-white/5',
      )}
    >
      <div className="mb-2 flex items-center gap-2 text-sm text-white/50">
        {icon}
        {label}
      </div>
      <p className="text-3xl font-bold text-white">{value}</p>
      {sub && <p className="mt-1 text-xs text-white/40">{sub}</p>}
      {progress !== undefined && (
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-[width,background-color] duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]"
            style={{
              width: `${Math.min(progress, 100)}%`,
              backgroundColor:
                progress > 25 ? '#f87171' : progress > 10 ? '#fbbf24' : '#34d399',
            }}
          />
        </div>
      )}
    </div>
  );
});
