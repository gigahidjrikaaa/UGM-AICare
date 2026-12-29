'use client';

import { memo, type ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle: string;
  icon: ReactNode;
  tone?: 'gold' | 'blue' | 'green' | 'red';
}

const toneStyles = {
  gold: {
    border: 'border-white/10',
    icon: 'border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]',
  },
  blue: {
    border: 'border-white/10',
    icon: 'border-[#8BB8E8]/28 bg-[#8BB8E8]/12 text-[#8BB8E8]',
  },
  green: {
    border: 'border-white/10',
    icon: 'border-[#6EC4A7]/30 bg-[#6EC4A7]/12 text-[#6EC4A7]',
  },
  red: {
    border: 'border-[#E88D72]/32',
    icon: 'border-[#E88D72]/32 bg-[#E88D72]/13 text-[#E88D72]',
  },
} as const;

const StatCard = memo(function StatCard({
  label,
  value,
  subtitle,
  icon,
  tone = 'gold',
}: StatCardProps) {
  const styles = toneStyles[tone];
  return (
    <div className={`rounded-2xl border bg-[#04112E]/90 p-5 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)] ${styles.border}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-slate-400">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#F8FAFC]">{value}</p>
          <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
        </div>
        <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${styles.icon}`}>
          {icon}
        </span>
      </div>
    </div>
  );
});

export default StatCard;
