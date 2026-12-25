import type * as api from '@/lib/appointments-api';

export const WEEK_DAYS: api.TimeSlot['day'][] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

export const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

export function formatDayLabel(day: api.TimeSlot['day']): string {
  return `${day.charAt(0).toUpperCase()}${day.slice(1)}`;
}

export function createEmptyTimeSlots(): api.TimeSlot[] {
  const slots: api.TimeSlot[] = [];
  WEEK_DAYS.forEach((day) => {
    HOURS.forEach((hour) => {
      slots.push({ day, hour, available: false });
    });
  });
  return slots;
}

/** Returns slots with Mon-Fri 09:00-17:00 pre-enabled as a sensible default schedule. */
export function createDefaultWorkingHoursSlots(): api.TimeSlot[] {
  const WORKING_DAYS: api.TimeSlot['day'][] = [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
  ];
  return createEmptyTimeSlots().map((slot) => ({
    ...slot,
    available: WORKING_DAYS.includes(slot.day) && slot.hour >= 9 && slot.hour < 17,
  }));
}

/** Sets a single cell to an explicit available value instead of toggling. Used for drag selection. */
export function setSlotAvailability(
  slots: api.TimeSlot[],
  day: api.TimeSlot['day'],
  hour: number,
  available: boolean,
): api.TimeSlot[] {
  return slots.map((slot) =>
    slot.day === day && slot.hour === hour ? { ...slot, available } : slot,
  );
}

function normalizeDay(value: string): api.TimeSlot['day'] | null {
  const lower = value.toLowerCase() as api.TimeSlot['day'];
  return WEEK_DAYS.includes(lower) ? lower : null;
}

function parseHourFromTime(value?: string | null): number | null {
  if (!value) {
    return null;
  }
  const [hourPart] = value.split(':');
  const parsed = Number.parseInt(hourPart, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function buildSlotsFromSchedule(
  schedule?: api.AvailabilitySchedule[],
): api.TimeSlot[] {
  const slots = createEmptyTimeSlots();
  if (!schedule || schedule.length === 0) {
    return slots;
  }

  const availableKeys = new Set<string>();
  schedule.forEach((entry) => {
    const day = normalizeDay(entry.day);
    if (!day) {
      return;
    }
    const startHour = parseHourFromTime(entry.start_time);
    const endHour = parseHourFromTime(entry.end_time);
    if (startHour === null || endHour === null) {
      return;
    }

    for (let hour = startHour; hour < endHour; hour += 1) {
      if (hour >= 0 && hour < 24) {
        availableKeys.add(`${day}-${hour}`);
      }
    }
  });

  return slots.map((slot) =>
    availableKeys.has(`${slot.day}-${slot.hour}`)
      ? { ...slot, available: true }
      : slot,
  );
}

export function buildScheduleFromSlots(
  slots: api.TimeSlot[],
): api.AvailabilitySchedule[] {
  const schedule: api.AvailabilitySchedule[] = [];

  WEEK_DAYS.forEach((day) => {
    const activeHours = slots
      .filter((slot) => slot.day === day && slot.available)
      .map((slot) => slot.hour)
      .sort((a, b) => a - b);

    if (activeHours.length === 0) {
      return;
    }

    let start = activeHours[0];
    let previous = activeHours[0];

    for (let index = 1; index < activeHours.length; index += 1) {
      const current = activeHours[index];
      if (current === previous + 1) {
        previous = current;
        continue;
      }

      schedule.push({
        day: formatDayLabel(day),
        start_time: `${start.toString().padStart(2, '0')}:00:00`,
        end_time: `${(previous + 1).toString().padStart(2, '0')}:00:00`,
        is_available: true,
      });

      start = current;
      previous = current;
    }

    schedule.push({
      day: formatDayLabel(day),
      start_time: `${start.toString().padStart(2, '0')}:00:00`,
      end_time: `${(previous + 1).toString().padStart(2, '0')}:00:00`,
      is_available: true,
    });
  });

  return schedule;
}

export function toggleDayAvailability(
  slots: api.TimeSlot[],
  day: api.TimeSlot['day'],
): api.TimeSlot[] {
  const daySlots = slots.filter((slot) => slot.day === day);
  const shouldEnable = !daySlots.every((slot) => slot.available);

  return slots.map((slot) =>
    slot.day === day ? { ...slot, available: shouldEnable } : slot,
  );
}

export function toggleHourAvailability(
  slots: api.TimeSlot[],
  hour: number,
): api.TimeSlot[] {
  const hourSlots = slots.filter((slot) => slot.hour === hour);
  const shouldEnable = !hourSlots.every((slot) => slot.available);

  return slots.map((slot) =>
    slot.hour === hour ? { ...slot, available: shouldEnable } : slot,
  );
}
