"use client";

import React from 'react';
import { FiInfo, FiMessageCircle, FiX, FiLoader } from 'react-icons/fi';
import type { JournalReflectionPointResponse } from '@/types/api';
import { SanctuaryBadge } from '@/components/ui/SanctuaryPrimitives';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';

interface ReflectionPointsPanelProps {
  reflectionPoints: JournalReflectionPointResponse[];
  entryDate?: string;
  isLoading?: boolean;
  onClose?: () => void;
  className?: string;
}

export default function ReflectionPointsPanel({
  reflectionPoints,
  entryDate,
  isLoading,
  onClose,
  className = '',
}: ReflectionPointsPanelProps) {
  if (isLoading) {
    return (
      <div className={`p-5 text-[#F8FAFC] sm:p-6 ${className}`}>
        <h3 className="text-base font-semibold text-[#8BB8E8]">Reflection Insights</h3>
        <div className="flex h-40 items-center justify-center gap-2">
          <FiLoader className="h-5 w-5 animate-spin text-[#8BB8E8] motion-reduce:animate-none" aria-hidden="true" />
          <p className="text-sm text-slate-300">Loading insights...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`p-5 text-[#F8FAFC] sm:p-6 ${className}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <SanctuaryBadge tone="mist" className="mb-2">
            <FiMessageCircle className="h-3 w-3" aria-hidden="true" />
            Reflection Insights
          </SanctuaryBadge>
          <h3 className="text-base font-semibold text-[#F8FAFC]">
            Gentle takeaways
            {entryDate && (
              <span className="ml-2 text-xs font-normal text-slate-400">
                {entryDate}
              </span>
            )}
          </h3>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className={`inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-white/10 text-slate-400 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white ${FOCUS_RING}`}
            aria-label="Close reflections"
          >
            <FiX size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      {reflectionPoints.length > 0 ? (
        <div className="max-h-[60vh] overflow-y-auto pr-1">
          <p className="mb-3 text-xs leading-relaxed text-slate-400">
            Personalized points based on your journal entries:
          </p>
          <ul className="space-y-2.5">
            {reflectionPoints.map((reflection) => (
              <li
                key={reflection.id}
                className="rounded-xl border border-white/10 bg-[#04112E]/85 p-3.5"
              >
                <div className="flex items-start gap-2.5">
                  <FiMessageCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#8BB8E8]"
                    aria-hidden="true"
                  />
                  <p className="text-sm leading-relaxed text-[#EFE6D5]">
                    {reflection.reflection_text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-xl bg-[#04112E]/60 px-4 py-8 text-center">
          <FiInfo size={24} className="mx-auto mb-2.5 text-[#8BB8E8]" aria-hidden="true" />
          <p className="text-sm text-slate-300">No reflection insights yet.</p>
          <p className="mt-1 text-xs text-slate-400">
            Keep journaling to receive personalized reflections.
          </p>
        </div>
      )}
    </div>
  );
}
