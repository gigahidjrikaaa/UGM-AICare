'use client';

import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FOCUS_RING } from '@/components/ui/a11y';
import { statusColors, toYmd } from '../utils';
import type { Appointment } from '../types';

interface AppointmentsCalendarViewProps {
  calendarMonth: Date;
  selectedCalendarDate: string;
  todayStr: string;
  appointmentsByDate: Map<string, Appointment[]>;
  onMonthChange: (nextMonth: Date) => void;
  onSelectDate: (ymd: string) => void;
}

export default function AppointmentsCalendarView({
  calendarMonth,
  selectedCalendarDate,
  todayStr,
  appointmentsByDate,
  onMonthChange,
  onSelectDate,
}: AppointmentsCalendarViewProps) {
  const calendarCells = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number; ymd: string } | null> = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push({ day, ymd: toYmd(new Date(year, month, day)) });
    }
    return cells;
  }, [calendarMonth]);

  const selectedDayAppointments = useMemo(
    () =>
      (appointmentsByDate.get(selectedCalendarDate) ?? [])
        .slice()
        .sort((a, b) => a.time.localeCompare(b.time)),
    [appointmentsByDate, selectedCalendarDate],
  );

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <div className="lg:col-span-3 bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() =>
              onMonthChange(
                new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1),
              )
            }
            className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/20 text-white/70 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-white hover:bg-white/10 ${FOCUS_RING}`}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="text-center">
            <h3 className="text-lg font-semibold text-white">
              {calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </h3>
            <button
              onClick={() => {
                const now = new Date();
                onMonthChange(new Date(now.getFullYear(), now.getMonth(), 1));
                onSelectDate(toYmd(now));
              }}
              className="text-xs text-white/50 transition hover:text-[#FFCA40]"
            >
              Jump to today
            </button>
          </div>
          <button
            onClick={() =>
              onMonthChange(
                new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1),
              )
            }
            className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/20 text-white/70 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-white hover:bg-white/10 ${FOCUS_RING}`}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wide text-white/40 mb-1">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label) => (
            <div key={label} className="py-1">
              {label}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell, index) => {
            if (!cell) {
              return <div key={`blank-${index}`} className="min-h-16 rounded-lg bg-white/[0.02]" />;
            }
            const dayAppointments = appointmentsByDate.get(cell.ymd) ?? [];
            const scheduledCount = dayAppointments.filter((a) => a.status === 'scheduled').length;
            const doneCount = dayAppointments.filter((a) => a.status === 'completed').length;
            const missedCount = dayAppointments.filter(
              (a) => a.status === 'cancelled' || a.status === 'no_show',
            ).length;
            const isSelected = selectedCalendarDate === cell.ymd;
            const isToday = cell.ymd === todayStr;

            return (
              <button
                key={cell.ymd}
                onClick={() => onSelectDate(cell.ymd)}
                className={`min-h-16 rounded-lg border p-1.5 text-left transition-colors ${
                  isSelected
                    ? 'border-[#FFCA40] bg-[#FFCA40]/15'
                    : 'border-white/10 bg-white/5 hover:border-white/30 hover:bg-white/10'
                }`}
              >
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-semibold ${
                    isToday ? 'bg-[#FFCA40] text-[#001D58]' : 'text-white/80'
                  }`}
                >
                  {cell.day}
                </span>
                {(scheduledCount > 0 || doneCount > 0 || missedCount > 0) && (
                  <span className="mt-1 flex flex-wrap gap-0.5">
                    {scheduledCount > 0 && (
                      <span className="rounded bg-[#FFCA40]/25 px-1 text-[11px] font-semibold text-[#FFCA40]">
                        {scheduledCount}
                      </span>
                    )}
                    {doneCount > 0 && (
                      <span className="rounded bg-green-500/25 px-1 text-[11px] font-semibold text-green-300">
                        {doneCount}
                      </span>
                    )}
                    {missedCount > 0 && (
                      <span className="rounded bg-white/15 px-1 text-[11px] font-semibold text-white/60">
                        {missedCount}
                      </span>
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-2 bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white">
          {new Date(selectedCalendarDate + 'T00:00:00').toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })}
        </h3>
        {selectedDayAppointments.length === 0 ? (
          <p className="mt-4 text-sm text-white/50">No appointments on this day.</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {selectedDayAppointments.map((appointment) => (
              <li
                key={appointment.appointment_id}
                className="rounded-xl border border-white/10 bg-white/5 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">{appointment.time}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-medium border ${statusColors[appointment.status]}`}
                  >
                    {appointment.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-white/70">
                  {appointment.patient_name || appointment.patient_id_hash}
                </p>
                <p className="text-[11px] text-white/40">
                  {appointment.type.replace('_', ' ')} · {appointment.duration_minutes}m
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
