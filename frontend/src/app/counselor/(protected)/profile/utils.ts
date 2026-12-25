import type { ScheduleSlot } from './types';

export const WEEK_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

// Hourly slots from 07:00 to 20:00 start times (21:00 end) — matches the
// admin availability grid contract.
export const SCHEDULE_HOURS = Array.from({ length: 15 }, (_, index) => 7 + index);

/** Key format used by the availabilitySlots state: "Monday-9". */
export const slotKey = (day: string, hour: number): string => `${day}-${hour}`;

const parseHourFromTime = (time: string): number | null => {
  const parsed = Number.parseInt(time.split(':')[0] ?? '', 10);
  return Number.isFinite(parsed) ? parsed : null;
};

export const buildSlotsFromSchedule = (
  schedule: ScheduleSlot[] | null | undefined,
): Record<string, boolean> => {
  const slots: Record<string, boolean> = {};
  for (const entry of schedule ?? []) {
    if (entry.is_available === false) continue;
    const start = parseHourFromTime(entry.start_time ?? '');
    const end = parseHourFromTime(entry.end_time ?? '');
    if (start == null || end == null) continue;
    for (let hour = start; hour < end; hour += 1) {
      slots[slotKey(entry.day, hour)] = true;
    }
  }
  return slots;
};

/** Contiguous active hourly ranges per day -> the admin schedule contract. */
export const buildScheduleFromSlots = (
  slots: Record<string, boolean>,
): ScheduleSlot[] => {
  const schedule: ScheduleSlot[] = [];
  for (const day of WEEK_DAYS) {
    const activeHours = SCHEDULE_HOURS.filter((hour) => slots[slotKey(day, hour)]);
    if (activeHours.length === 0) continue;
    let start = activeHours[0];
    let previous = activeHours[0];
    const pushRange = (rangeStart: number, rangeEnd: number) => {
      schedule.push({
        day,
        start_time: `${String(rangeStart).padStart(2, '0')}:00:00`,
        end_time: `${String(rangeEnd).padStart(2, '0')}:00:00`,
        is_available: true,
      });
    };
    for (const hour of activeHours.slice(1)) {
      if (hour === previous + 1) {
        previous = hour;
        continue;
      }
      pushRange(start, previous + 1);
      start = hour;
      previous = hour;
    }
    pushRange(start, previous + 1);
  }
  return schedule;
};

export const inputClass =
  'w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-sm text-white placeholder:text-white/30 focus:border-[#FFCA40] focus:ring-1 focus:ring-[#FFCA40] focus:outline-none';

export const formatTime = (value: string): string => value.slice(0, 5);

export const formatFee = (fee: number | null | undefined): string =>
  fee == null ? 'Not set' : `Rp ${fee.toLocaleString('id-ID')}`;
