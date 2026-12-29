// frontend/src/components/features/journaling/ActivityCalendar.tsx
"use client";

import React from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addMonths,
  subMonths,
  addDays,
  isSameMonth,
  isSameDay,
  isAfter,
  startOfDay,
} from 'date-fns';
import { id } from 'date-fns/locale';
import { FiChevronLeft, FiChevronRight, FiLoader } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';

export interface ActivityData {
  hasJournal: boolean;
  hasConversation: boolean;
}

export interface ActivitySummary {
  [dateStr: string]: ActivityData;
}

interface ActivityCalendarProps {
  currentMonth: Date;
  activityData: ActivitySummary;
  onMonthChange: (newMonth: Date) => void;
  isLoading?: boolean;
  onDateClick?: (date: Date) => void;
}

const DAY_NAMES = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export default function ActivityCalendar({
  currentMonth,
  activityData,
  onMonthChange,
  isLoading = false,
  onDateClick,
}: ActivityCalendarProps) {
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days: Date[] = [];
  let cursor = startDate;
  while (cursor <= endDate) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }

  const today = startOfDay(new Date());

  const getDayClasses = (day: Date): string => {
    const dateStr = format(day, 'yyyy-MM-dd');
    const data = activityData[dateStr];
    const isFutureDay = isAfter(startOfDay(day), today);
    const inMonth = isSameMonth(day, monthStart);

    const base = `relative flex aspect-square flex-col items-center justify-center rounded-lg border text-xs tabular-nums ${SANCTUARY_MOTION.control} ${
      onDateClick && inMonth ? `cursor-pointer active:scale-[0.95] ${FOCUS_RING}` : 'cursor-default'
    }`;

    if (!inMonth) {
      return `${base} border-transparent text-slate-600`;
    }

    let tone = 'border-transparent text-slate-200';
    if (data && !isFutureDay) {
      if (data.hasJournal && data.hasConversation) {
        tone = 'border-[#FFCA40]/40 bg-[#FFCA40]/18 text-[#FFCA40] font-semibold';
      } else if (data.hasJournal) {
        tone = 'border-[#6EC4A7]/35 bg-[#6EC4A7]/18 text-[#EFE6D5] font-medium';
      } else if (data.hasConversation) {
        tone = 'border-[#8BB8E8]/35 bg-[#8BB8E8]/18 text-[#EFE6D5] font-medium';
      }
    } else if (isFutureDay) {
      tone = 'border-transparent text-slate-500';
    }

    const hover =
      onDateClick && !isFutureDay
        ? '[@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.06]'
        : onDateClick && isFutureDay
          ? '[@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.03]'
          : '';

    const todayRing = isSameDay(day, today) ? 'ring-1 ring-[#FFCA40]/85 ring-offset-0' : '';

    return `${base} ${tone} ${hover} ${todayRing}`;
  };

  const handleDayClick = (date: Date) => {
    if (!onDateClick) return;
    if (isAfter(startOfDay(date), today)) {
      toast.error('You can write a journal for today or a past date.', {
        duration: 4000,
        position: 'bottom-center',
      });
      return;
    }
    onDateClick(date);
  };

  return (
    <div className="rounded-xl bg-[#021029]/75 p-3">
      {/* Month Navigation */}
      <div className="mb-3 flex items-center justify-between px-0.5">
        <button
          type="button"
          onClick={() => onMonthChange(subMonths(currentMonth, 1))}
          className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white ${FOCUS_RING}`}
          aria-label="Previous month"
        >
          <FiChevronLeft size={16} aria-hidden="true" />
        </button>
        <h3 className="text-sm font-semibold text-[#F8FAFC] sm:text-base">
          {format(currentMonth, 'MMMM yyyy', { locale: id })}
        </h3>
        <button
          type="button"
          onClick={() => onMonthChange(addMonths(currentMonth, 1))}
          className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white ${FOCUS_RING}`}
          aria-label="Next month"
        >
          <FiChevronRight size={16} aria-hidden="true" />
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="relative grid grid-cols-7 gap-1 sm:gap-1.5">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-[#021029]/80">
            <FiLoader
              className="h-5 w-5 animate-spin text-[#FFCA40] motion-reduce:animate-none"
              aria-hidden="true"
            />
          </div>
        )}

        {DAY_NAMES.map((name) => (
          <div
            key={name}
            className="pb-1 text-center text-[11px] font-medium text-slate-400"
          >
            {name}
          </div>
        ))}

        {days.map((d) => {
          const dateKey = format(d, 'yyyy-MM-dd');
          const inMonth = isSameMonth(d, monthStart);
          const isFuture = isAfter(startOfDay(d), today);
          const isInteractive = Boolean(onDateClick && inMonth);
          const entry = activityData[dateKey];

          return (
            <div
              key={dateKey}
              className={getDayClasses(d)}
              onClick={isInteractive ? () => handleDayClick(d) : undefined}
              onKeyDown={
                isInteractive
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleDayClick(d);
                      }
                    }
                  : undefined
              }
              role={isInteractive ? 'button' : undefined}
              tabIndex={isInteractive ? 0 : undefined}
              aria-label={isInteractive ? `Journal for ${format(d, 'MMMM d, yyyy')}` : undefined}
            >
              <span>{format(d, 'd')}</span>
              {inMonth && !isFuture && (entry?.hasJournal || entry?.hasConversation) && (
                <span className="mt-0.5 flex items-center gap-0.5" aria-hidden="true">
                  {entry.hasJournal && <span className="h-1 w-1 rounded-full bg-[#6EC4A7]" />}
                  {entry.hasConversation && <span className="h-1 w-1 rounded-full bg-[#8BB8E8]" />}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-white/10 pt-2.5 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#6EC4A7]" aria-hidden="true" />
          Journal
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#8BB8E8]" aria-hidden="true" />
          Chat
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#FFCA40]" aria-hidden="true" />
          Both
        </span>
      </div>
    </div>
  );
}
