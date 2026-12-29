'use client';

import React from 'react';
import { Heart, Shield, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

type StatBarColor =
  | 'sage'
  | 'mist'
  | 'terracotta'
  | 'gold'
  | 'pink'
  | 'blue'
  | 'purple'
  | 'cyan';

interface StatBarProps {
  label: string;
  value: number;
  maxValue: number;
  icon: 'joy' | 'care' | 'harmony';
  color: StatBarColor;
  showPercentage?: boolean;
  animated?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const ICON_MAP = {
  joy: Sparkles,
  care: Heart,
  harmony: Shield,
};

const COLOR_CONFIG: Record<StatBarColor, { bar: string; text: string; iconBg: string }> = {
  sage: { bar: 'bg-[#6EC4A7]', text: 'text-[#6EC4A7]', iconBg: 'bg-[#6EC4A7]/12' },
  mist: { bar: 'bg-[#8BB8E8]', text: 'text-[#8BB8E8]', iconBg: 'bg-[#8BB8E8]/12' },
  terracotta: { bar: 'bg-[#E88D72]', text: 'text-[#E88D72]', iconBg: 'bg-[#E88D72]/13' },
  gold: { bar: 'bg-[#FFCA40]', text: 'text-[#FFCA40]', iconBg: 'bg-[#FFCA40]/12' },
  // Legacy prop aliases mapped to canonical Sanctuary mineral palette
  cyan: { bar: 'bg-[#6EC4A7]', text: 'text-[#6EC4A7]', iconBg: 'bg-[#6EC4A7]/12' },
  blue: { bar: 'bg-[#8BB8E8]', text: 'text-[#8BB8E8]', iconBg: 'bg-[#8BB8E8]/12' },
  purple: { bar: 'bg-[#8BB8E8]', text: 'text-[#8BB8E8]', iconBg: 'bg-[#8BB8E8]/12' },
  pink: { bar: 'bg-[#E88D72]', text: 'text-[#E88D72]', iconBg: 'bg-[#E88D72]/13' },
};

const SIZE_CONFIG = {
  sm: { container: 'p-3.5', icon: 'h-4 w-4', text: 'text-sm', bar: 'h-1.5' },
  md: { container: 'p-4', icon: 'h-5 w-5', text: 'text-base', bar: 'h-1.5' },
  lg: { container: 'p-5', icon: 'h-6 w-6', text: 'text-lg', bar: 'h-2' },
};

/**
 * CareQuest stat meter rendered with matte Sanctuary surfaces and GPU scaleX bar.
 */
export const StatBar: React.FC<StatBarProps> = ({
  label,
  value,
  maxValue,
  icon,
  color,
  showPercentage = true,
  animated = true,
  size = 'md',
  className,
}) => {
  const Icon = ICON_MAP[icon];
  const colors = COLOR_CONFIG[color];
  const sizes = SIZE_CONFIG[size];
  const safeMax = maxValue > 0 ? maxValue : 1;
  const safeValue = Math.max(0, Number.isFinite(value) ? value : 0);
  const ratio = Math.max(0, Math.min(1, safeValue / safeMax));
  const percentage = Math.round(ratio * 100);

  return (
    <div
      className={cn(
        'rounded-xl border border-white/10 bg-[#04112E]/90',
        sizes.container,
        className,
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              'inline-flex items-center justify-center rounded-lg p-1.5',
              colors.iconBg,
              colors.text,
            )}
          >
            <Icon className={sizes.icon} aria-hidden="true" />
          </span>
          <span className={cn('font-semibold text-[#F8FAFC]', sizes.text)}>{label}</span>
        </div>
        <div className={cn('font-semibold tabular-nums', colors.text, sizes.text)}>
          <span>{Math.round(safeValue)}</span>
          <span className="text-slate-400">/{Math.round(safeMax)}</span>
        </div>
      </div>

      <div className="space-y-1.5">
        <div
          role="progressbar"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={label}
          className={cn('w-full overflow-hidden rounded-full bg-white/10', sizes.bar)}
        >
          <div
            className={cn(
              'h-full w-full origin-left rounded-full',
              colors.bar,
              animated &&
                'transition-transform duration-350 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
            )}
            style={{ transform: `scaleX(${ratio})` }}
          />
        </div>
        {showPercentage && (
          <div className="text-right text-xs tabular-nums text-slate-400">{percentage}%</div>
        )}
      </div>
    </div>
  );
};
