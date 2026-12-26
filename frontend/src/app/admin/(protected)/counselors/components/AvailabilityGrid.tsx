'use client';

import { memo, useEffect, useMemo, useRef } from 'react';
import type * as api from '@/lib/appointments-api';
import { HOURS, WEEK_DAYS, formatDayLabel } from '../scheduleUtils';

interface AvailabilityGridProps {
  slots: api.TimeSlot[];
  /** Set a single cell to an explicit value — used for both click and drag interactions. */
  onSetSlot: (day: api.TimeSlot['day'], hour: number, available: boolean) => void;
  onToggleDay: (day: api.TimeSlot['day']) => void;
  onToggleHour: (hour: number) => void;
}

export const AvailabilityGrid = memo(function AvailabilityGrid({
  slots,
  onSetSlot,
  onToggleDay,
  onToggleHour,
}: AvailabilityGridProps) {
  const isDraggingRef = useRef(false);
  const dragIntentRef = useRef<boolean>(false);

  const slotLookup = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const slot of slots) {
      map.set(`${slot.day}-${slot.hour}`, slot.available);
    }
    return map;
  }, [slots]);

  const totalActive = useMemo(
    () => slots.filter((slot) => slot.available).length,
    [slots],
  );

  useEffect(() => {
    const handlePointerUp = () => {
      isDraggingRef.current = false;
    };
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex gap-1 overflow-x-auto pb-2">
        <div className="w-14 shrink-0" aria-hidden />
        {WEEK_DAYS.map((day) => {
          const availableCount = slots.filter(
            (slot) => slot.day === day && slot.available,
          ).length;
          return (
            <button
              key={day}
              type="button"
              onClick={() => onToggleDay(day)}
              className="flex-1 text-xs text-white/60 bg-white/5 border border-white/10 rounded px-2 py-1 hover:text-[#FFCA40] hover:border-[#FFCA40]/60 transition-colors"
              title={`Toggle all ${formatDayLabel(day)} slots (${availableCount}/24 available)`}
            >
              {formatDayLabel(day).slice(0, 3)}
              <span className="block text-[10px] text-white/40">
                {availableCount}/24
              </span>
            </button>
          );
        })}
      </div>

      <div className="space-y-1">
        {HOURS.map((hour) => {
          const availableCount = slots.filter(
            (slot) => slot.hour === hour && slot.available,
          ).length;

          return (
            <div key={hour} className="grid grid-cols-8 gap-1">
              <button
                type="button"
                onClick={() => onToggleHour(hour)}
                className="text-xs text-white/50 hover:text-[#FFCA40] text-center py-1 rounded transition-colors bg-white/5 hover:bg-white/10"
                title={`Toggle ${hour.toString().padStart(2, '0')}:00 for all days (${availableCount}/7 available)`}
              >
                {hour.toString().padStart(2, '0')}:00
              </button>

              {WEEK_DAYS.map((day) => {
                const isAvailable = slotLookup.get(`${day}-${hour}`) ?? false;

                return (
                  <div
                    key={`${day}-${hour}`}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isAvailable}
                    aria-label={`${formatDayLabel(day)} ${hour.toString().padStart(2, '0')}:00 — ${isAvailable ? 'Available' : 'Unavailable'}`}
                    style={{ touchAction: 'none' }}
                    onPointerDown={(e) => {
                      if (e.button !== 0 && e.pointerType === 'mouse') return;
                      e.preventDefault();
                      isDraggingRef.current = true;
                      dragIntentRef.current = !isAvailable;
                      onSetSlot(day, hour, !isAvailable);
                    }}
                    onPointerEnter={() => {
                      if (!isDraggingRef.current) return;
                      onSetSlot(day, hour, dragIntentRef.current);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSetSlot(day, hour, !isAvailable);
                      }
                    }}
                    className={`py-2 rounded cursor-pointer transition-[background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                      isAvailable
                        ? 'bg-green-500/30 border border-green-400/50 hover:bg-green-500/40'
                        : 'bg-white/5 border border-white/10 hover:bg-white/10'
                    }`}
                    title={`${formatDayLabel(day)} ${hour.toString().padStart(2, '0')}:00 — ${isAvailable ? 'Available' : 'Unavailable'}`}
                  />
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-4 mt-4 pt-4 border-t border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-500/30 border border-green-400/50 rounded" />
          <span className="text-xs text-white/60">Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-white/5 border border-white/10 rounded" />
          <span className="text-xs text-white/60">Unavailable</span>
        </div>
        <div className="ml-auto text-xs text-white/50">
          {totalActive} / {slots.length} slots available
        </div>
      </div>
    </div>
  );
});
