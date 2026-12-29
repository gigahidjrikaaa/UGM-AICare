"use client";

import React, { useState } from 'react';
import { FiCalendar, FiGrid, FiList } from 'react-icons/fi';
import { SanctuaryCard } from '@/components/ui/SanctuaryPrimitives';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';
import ActivityCalendar from './ActivityCalendar';
import type { ActivitySummary } from './ActivityCalendar';

interface EnhancedActivityCalendarProps {
  currentMonth: Date;
  activityData: ActivitySummary;
  onMonthChange: (newMonth: Date) => void;
  isLoading?: boolean;
  onDateClick?: (date: Date) => void;
  className?: string;
}

type CalendarViewMode = 'monthly' | 'list';

export default function EnhancedActivityCalendar({
  currentMonth,
  activityData,
  onMonthChange,
  isLoading = false,
  onDateClick,
  className = '',
}: EnhancedActivityCalendarProps) {
  const [viewMode, setViewMode] = useState<CalendarViewMode>('monthly');

  const sortedDates = Object.keys(activityData)
    .filter((date) => {
      const dateObj = new Date(date);
      const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
      return dateObj >= monthStart && dateObj <= monthEnd;
    })
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  const listEntries = sortedDates.map((dateStr) => ({
    date: new Date(dateStr),
    dateStr,
    ...activityData[dateStr],
  }));

  return (
    <SanctuaryCard padding="sm" className={className}>
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-semibold text-[#F8FAFC]">
          <FiCalendar className="h-4 w-4 text-[#FFCA40]" aria-hidden="true" />
          Activity Calendar
        </h3>
        <div
          role="group"
          aria-label="Calendar view mode"
          className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#071A42]/90 p-1"
        >
          <button
            type="button"
            onClick={() => setViewMode('monthly')}
            aria-pressed={viewMode === 'monthly'}
            aria-label="Monthly view"
            className={`inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING} ${
              viewMode === 'monthly'
                ? 'bg-[#FFCA40] text-[#000B1F]'
                : 'text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white'
            }`}
            title="Monthly View"
          >
            <FiGrid size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            aria-label="List view"
            className={`inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING} ${
              viewMode === 'list'
                ? 'bg-[#FFCA40] text-[#000B1F]'
                : 'text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white'
            }`}
            title="List View"
          >
            <FiList size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      {viewMode === 'monthly' ? (
        <ActivityCalendar
          currentMonth={currentMonth}
          activityData={activityData}
          onMonthChange={onMonthChange}
          isLoading={isLoading}
          onDateClick={onDateClick}
        />
      ) : (
        <div className="max-h-[400px] space-y-2 overflow-y-auto pr-0.5">
          {listEntries.length > 0 ? (
            listEntries.map((entry) => (
              <button
                key={entry.dateStr}
                type="button"
                onClick={() => onDateClick?.(entry.date)}
                className={`flex min-h-11 w-full items-center justify-between rounded-xl border border-white/10 bg-[#021029]/75 px-3.5 py-2.5 text-left ${SANCTUARY_MOTION.control} active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/45 ${FOCUS_RING}`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {entry.hasJournal && (
                      <span className="h-2.5 w-2.5 rounded-full bg-[#6EC4A7]" title="Journal" />
                    )}
                    {entry.hasConversation && (
                      <span className="h-2.5 w-2.5 rounded-full bg-[#8BB8E8]" title="Chat" />
                    )}
                  </div>
                  <span className="text-sm font-medium text-[#F8FAFC] tabular-nums">
                    {entry.date.toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {entry.hasJournal && entry.hasConversation
                    ? 'Journal & Chat'
                    : entry.hasJournal
                      ? 'Journal'
                      : 'Chat'}
                </span>
              </button>
            ))
          ) : (
            <div className="rounded-xl bg-[#021029]/60 py-8 text-center text-sm text-slate-400">
              No activity this month
            </div>
          )}
        </div>
      )}
    </SanctuaryCard>
  );
}
