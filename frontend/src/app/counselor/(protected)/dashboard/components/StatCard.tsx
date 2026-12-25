'use client';

import { memo, type ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle: string;
  icon: ReactNode;
  tone?: 'gold' | 'blue' | 'green' | 'red';
}

const toneClasses = {
  gold: 'border-[#FFCA40]/30 from-[#FFCA40]/15 to-[#FFCA40]/5 text-[#FFCA40]',
  blue: 'border-blue-500/30 from-blue-500/15 to-blue-500/5 text-blue-300',
  green: 'border-emerald-500/30 from-emerald-500/15 to-emerald-500/5 text-emerald-300',
  red: 'border-red-500/30 from-red-500/20 to-red-500/5 text-red-300',
};

const StatCard = memo(function StatCard({
  label,
  value,
  subtitle,
  icon,
  tone = 'gold',
}: StatCardProps) {
  return (
    <div className={`rounded-2xl border bg-linear-to-br p-5 ${toneClasses[tone]}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-white/55">{label}</p>
          <p className="mt-1 text-2xl font-bold text-white">{value}</p>
          <p className="mt-1 text-xs text-white/55">{subtitle}</p>
        </div>
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10">
          {icon}
        </span>
      </div>
    </div>
  );
});

export default StatCard;
