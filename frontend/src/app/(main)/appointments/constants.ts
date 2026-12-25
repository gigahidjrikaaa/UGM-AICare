import type { Appointment } from '@/lib/appointments-api';

export type AppointmentsTab = 'upcoming' | 'history' | 'counselors';

export const DEFAULT_APPOINTMENT_LOCATION = {
  lat: -7.769689,
  lng: 110.378349,
  name: 'Gadjah Mada Medical Center',
  address: 'Jl. Farmako, Sekip Utara, Yogyakarta 55281',
} as const;

export const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
] as const;

export function buildGoogleCalendarUrl(appointment: Appointment): string {
  const startTime = new Date(appointment.appointment_datetime);
  const endTime = new Date(startTime.getTime() + 60 * 60 * 1000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    `${appointment.appointment_type.name} - ${appointment.counselor.name}`,
  )}&dates=${fmt(startTime)}/${fmt(endTime)}&details=${encodeURIComponent(
    appointment.notes || '',
  )}&location=${encodeURIComponent(DEFAULT_APPOINTMENT_LOCATION.address)}&sf=true&output=xml`;
}
