export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show';
export type AppointmentType = 'in_person' | 'video_call' | 'phone_call';
export type ActionMode = 'complete' | 'reschedule' | 'cancel' | 'no_show';

export interface BackendAppointmentType {
  id: number;
  name: string;
  duration_minutes: number;
}

export interface BackendAppointmentUser {
  id: number;
  name?: string | null;
}

export interface BackendAppointment {
  id: number;
  user_id: number;
  appointment_datetime: string;
  status: string;
  notes?: string | null;
  appointment_type?: BackendAppointmentType;
  user?: BackendAppointmentUser;
}

export interface Appointment {
  appointment_id: string;
  patient_id_hash: string;
  patient_name?: string;
  date: string;
  time: string;
  duration_minutes: number;
  type: AppointmentType;
  status: AppointmentStatus;
  location?: string;
  notes?: string;
}
