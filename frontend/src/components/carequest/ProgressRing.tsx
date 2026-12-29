'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { SANCTUARY_COLORS, SANCTUARY_EASING } from '@/lib/designSystem';
import { cn } from '@/lib/utils';

type ProgressRingColor =
  | 'gold'
  | 'sage'
  | 'mist'
  | 'terracotta'
  | 'blue'
  | 'purple'
  | 'cyan'
  | 'pink';

interface ProgressRingProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: ProgressRingColor;
  showPercentage?: boolean;
  label?: string;
  animated?: boolean;
  className?: string;
  children?: React.ReactNode;
}

const COLOR_CONFIG: Record<ProgressRingColor, { stroke: string; text: string }> = {
  gold: { stroke: SANCTUARY_COLORS.gold, text: 'text-[#FFCA40]' },
  sage: { stroke: SANCTUARY_COLORS.sage, text: 'text-[#6EC4A7]' },
  mist: { stroke: SANCTUARY_COLORS.mist, text: 'text-[#8BB8E8]' },
  terracotta: { stroke: SANCTUARY_COLORS.terracotta, text: 'text-[#E88D72]' },
  // Legacy prop aliases mapped to canonical Sanctuary mineral palette
  blue: { stroke: SANCTUARY_COLORS.mist, text: 'text-[#8BB8E8]' },
  purple: { stroke: SANCTUARY_COLORS.mist, text: 'text-[#8BB8E8]' },
  cyan: { stroke: SANCTUARY_COLORS.sage, text: 'text-[#6EC4A7]' },
  pink: { stroke: SANCTUARY_COLORS.terracotta, text: 'text-[#E88D72]' },
};

/**
 * Circular progress indicator styled for the Low-Arousal Editorial Sanctuary palette.
 */
export const ProgressRing: React.FC<ProgressRingProps> = ({
  progress,
  size = 120,
  strokeWidth = 8,
  color = 'gold',
  showPercentage = true,
  label,
  animated = true,
  className,
  children,
}) => {
  const reduceMotion = !!useReducedMotion();
  const clamped = Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0));
  const config = COLOR_CONFIG[color];
  const radius = Math.max(0, (size - strokeWidth) / 2);
  const circumference = radius * 2 * Math.PI;
  const targetOffset = circumference - (clamped / 100) * circumference;
  const shouldAnimate = animated && !reduceMotion;

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `${Math.round(clamped)}%`}
      className={cn('relative inline-flex items-center justify-center', className)}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255, 255, 255, 0.10)"
          strokeWidth={strokeWidth}
          fill="none"
        />

        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={config.stroke}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={shouldAnimate ? { strokeDashoffset: circumference } : { strokeDashoffset: targetOffset }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={shouldAnimate ? { duration: 0.35, ease: SANCTUARY_EASING } : { duration: 0 }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {children ?? (
          <>
            {showPercentage && (
              <span className={cn('text-2xl font-bold tabular-nums', config.text)}>
                {Math.round(clamped)}%
              </span>
            )}
            {label && <span className="mt-1 text-xs text-slate-400">{label}</span>}
          </>
        )}
      </div>
    </div>
  );
};
