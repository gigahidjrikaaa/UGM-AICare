// frontend/src/components/features/journaling/StreakDisplay.tsx
"use client";

import React from 'react';
import { FiActivity, FiAward } from 'react-icons/fi';
import { motion, useReducedMotion } from 'framer-motion';
import { SanctuaryBadge } from '@/components/ui/SanctuaryPrimitives';
import { SANCTUARY_EASING } from '@/lib/designSystem';

interface StreakDisplayProps {
  currentStreak: number;
  longestStreak: number;
  isLoading?: boolean;
}

export default function StreakDisplay({
  currentStreak,
  longestStreak,
  isLoading,
}: StreakDisplayProps) {
  const prefersReducedMotion = useReducedMotion();

  if (isLoading) {
    return (
      <div className="mb-4 flex items-center justify-center gap-3 sm:justify-start motion-safe:animate-pulse">
        <div className="h-7 w-32 rounded-lg bg-white/10" />
        <div className="h-7 w-32 rounded-lg bg-white/10" />
      </div>
    );
  }

  if (currentStreak <= 0 && longestStreak <= 0) {
    return null;
  }

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: SANCTUARY_EASING }}
      className="mb-4 flex flex-wrap items-center justify-center gap-2.5 sm:justify-start"
      aria-live="polite"
    >
      {currentStreak > 0 && (
        <SanctuaryBadge
          tone="gold"
          className="px-3 py-1.5 text-xs tabular-nums"
          title={`Current activity streak: ${currentStreak} days`}
          aria-label={`Current activity streak: ${currentStreak} days`}
        >
          <FiActivity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{currentStreak}-day streak</span>
        </SanctuaryBadge>
      )}

      {longestStreak > 0 && longestStreak !== currentStreak && (
        <SanctuaryBadge
          tone="neutral"
          className="px-3 py-1.5 text-xs tabular-nums"
          title={`Longest streak: ${longestStreak} days`}
          aria-label={`Longest streak achieved: ${longestStreak} days`}
        >
          <FiAward className="h-3.5 w-3.5 shrink-0 text-[#FFCA40]" aria-hidden="true" />
          <span>Longest: {longestStreak} days</span>
        </SanctuaryBadge>
      )}

      {longestStreak > 0 && longestStreak === currentStreak && (
        <SanctuaryBadge
          tone="gold"
          className="px-3 py-1.5 text-xs tabular-nums"
          title={`Current streak matches longest: ${longestStreak} days`}
          aria-label={`Current streak matches longest streak: ${longestStreak} days`}
        >
          <FiAward className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Personal best</span>
        </SanctuaryBadge>
      )}
    </motion.div>
  );
}
