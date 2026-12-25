export interface AppointmentUser {
  id: number;
  email: string | null;
  avatar_url?: string | null;
}

export interface AppointmentTherapist {
  id: number;
  name: string;
  specialization: string | null;
  is_available: boolean;
  image_url?: string | null;
}

export interface Appointment {
  id: number;
  user: AppointmentUser;
  counselor: AppointmentTherapist;
  appointment_type: string;
  appointment_datetime: string;
  notes: string | null;
  status: string;
  created_at: string;
}

export type ViewMode = 'cards' | 'list';
export type QuickFilter = 'all' | 'today' | 'upcoming' | 'past';

export interface AppointmentStats {
  total: number;
  scheduled: number;
  completed: number;
  cancelled: number;
  upcoming: number;
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatTime(dateString: string): string {
  return new Date(dateString).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
