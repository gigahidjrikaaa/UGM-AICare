'use client';

import type { Dispatch, SetStateAction } from 'react';
import { FiCalendar, FiClock } from 'react-icons/fi';
import { formatTime, SCHEDULE_HOURS, slotKey, WEEK_DAYS } from '../utils';
import { FOCUS_RING } from '@/components/ui/a11y';
import type { ScheduleSlot } from '../types';

interface WeeklyAvailabilityCardProps {
  isEditing: boolean;
  availabilitySlots: Record<string, boolean>;
  onAvailabilitySlotsChange: Dispatch<SetStateAction<Record<string, boolean>>>;
  scheduleByDay: Array<{ day: string; slots: ScheduleSlot[] }>;
}

export default function WeeklyAvailabilityCard({
  isEditing,
  availabilitySlots,
  onAvailabilitySlotsChange,
  scheduleByDay,
}: WeeklyAvailabilityCardProps) {
  return (
    <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-6">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
        <FiCalendar className="w-5 h-5 text-[#FFCA40]" />
        Weekly Availability
      </h3>
      {isEditing ? (
        <div>
          <p className="mb-3 text-xs leading-relaxed text-white/40">
            Click hour cells to toggle when students can book you. Saved with the profile.
          </p>
          <div className="overflow-x-auto">
            <table className="border-collapse">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 bg-[#0a1c3f] pr-2 text-left text-[10px] font-medium uppercase tracking-wide text-white/40">
                    Day
                  </th>
                  {SCHEDULE_HOURS.map((hour) => (
                    <th
                      key={hour}
                      className="px-1 pb-2 text-xs font-medium text-white/50"
                      title={`${hour}:00`}
                    >
                      {hour}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {WEEK_DAYS.map((day) => (
                  <tr key={day}>
                    <td className="sticky left-0 z-10 bg-[#0a1c3f] pr-2 text-xs font-medium text-white/80">
                      {day.slice(0, 3)}
                    </td>
                    {SCHEDULE_HOURS.map((hour) => {
                      const active = Boolean(availabilitySlots[slotKey(day, hour)]);
                      return (
                        <td key={`${day}-${hour}`} className="p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              onAvailabilitySlotsChange((prev) => ({
                                ...prev,
                                [slotKey(day, hour)]: !active,
                              }))
                            }
                            aria-pressed={active}
                            aria-label={`${day} ${hour}:00 ${active ? 'available' : 'unavailable'}`}
                            className={`h-11 w-11 min-h-11 min-w-11 rounded-md transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING} ${
                              active ? 'bg-[#FFCA40] hover:bg-[#ffd45c]' : 'bg-white/10 hover:bg-white/25'
                            }`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : scheduleByDay.length === 0 ? (
        <p className="text-sm text-white/40">
          No availability slots configured. Use Edit profile to set your weekly hours.
        </p>
      ) : (
        <div className="space-y-3">
          {scheduleByDay.map(({ day, slots }) => (
            <div key={day} className="flex items-start gap-3">
              <div className="w-24 pt-1">
                <span className="text-sm font-medium text-white">{day}</span>
              </div>
              <div className="flex-1 flex flex-wrap gap-2">
                {slots.map((slot, index) => (
                  <span
                    key={`${day}-${index}`}
                    className="px-3 py-1 bg-white/10 border border-white/20 rounded-lg text-xs text-white/80 flex items-center gap-1.5"
                  >
                    <FiClock className="w-3 h-3 text-[#FFCA40]" />
                    {formatTime(slot.start_time)}–{formatTime(slot.end_time)}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
