export interface CaseItem {
  id: string;
  user_hash: string;
  user_id?: number | null;
  severity: 'low' | 'med' | 'high' | 'critical';
  status: 'new' | 'in_progress' | 'waiting' | 'closed' | 'resolved';
  created_at: string;
  updated_at: string;
  summary_redacted?: string;
  user_email?: string;
  user_phone?: string;
  telegram_username?: string;
}

export interface CaseNote {
  id: number;
  case_id: string;
  user_hash?: string;
  note: string;
  author_id: number | null;
  created_at: string;
}

export interface PlanStep {
  title: string;
  description?: string;
  completed?: boolean;
}

export interface TreatmentPlan {
  id: number;
  user_id: number;
  user_email?: string;
  plan_title: string;
  risk_level?: number;
  status: string;
  is_active: boolean;
  total_steps: number;
  completed_steps: number;
  plan_steps: PlanStep[];
  created_at: string;
  updated_at: string;
}

export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show';
export type AppointmentType = 'in_person' | 'video_call' | 'phone_call';

export interface BackendAppointmentType {
  name: string;
  duration_minutes: number;
}

export interface BackendAppointmentUser {
  id?: number;
  email?: string | null;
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
  date: string;
  time: string;
  duration_minutes: number;
  type: AppointmentType;
  status: AppointmentStatus;
  notes?: string;
}

export interface PatientProfile {
  user_hash: string;
  user_email?: string;
  user_phone?: string;
  telegram_username?: string;
  status: 'active' | 'inactive' | 'discharged';
  highest_severity: string;
  total_cases: number;
  active_cases: number;
  first_seen: string | null;
}

export interface PatientIdentityScope {
  trustedEmails: string[];
}

export type TabId = 'cases' | 'notes' | 'plans' | 'appointments';
export type ScopeNoticeTone = 'neutral' | 'warning';

export interface AsyncCollectionState<T> {
  loading: boolean;
  error: string | null;
  data: T[];
}
