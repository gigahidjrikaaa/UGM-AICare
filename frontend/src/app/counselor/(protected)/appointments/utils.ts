import { FiClock, FiMapPin, FiVideo } from 'react-icons/fi';
import type { AppointmentStatus, AppointmentType } from './types';

export const statusColors: Record<AppointmentStatus, string> = {
  scheduled: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  completed: 'bg-green-500/20 text-green-300 border-green-500/30',
  cancelled: 'bg-red-500/20 text-red-300 border-red-500/30',
  no_show: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
};

export const typeIcons = {
  in_person: FiMapPin,
  video_call: FiVideo,
  phone_call: FiClock,
};

export const toYmd = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const toHm = (date: Date): string => {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

export const mapStatus = (raw: string): AppointmentStatus => {
  switch (raw) {
    case 'scheduled':
    case 'completed':
    case 'cancelled':
    case 'no_show':
      return raw;
    case 'moved':
      return 'scheduled';
    default:
      return 'scheduled';
  }
};

export const inferType = (appointmentTypeName?: string): AppointmentType => {
  const name = (appointmentTypeName || '').toLowerCase();
  if (name.includes('video') || name.includes('online')) return 'video_call';
  if (name.includes('phone') || name.includes('call')) return 'phone_call';
  return 'in_person';
};
