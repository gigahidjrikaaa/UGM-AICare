export interface CounselorEducation {
  degree?: string;
  institution?: string;
  year?: number;
  field_of_study?: string;
}

export interface CounselorCertification {
  name?: string;
  issuing_organization?: string;
  year?: number;
}

export interface Counselor {
  id: number;
  name: string;
  specialization: string | null;
  image_url: string | null;
  is_available: boolean;
  bio?: string | null;
  years_of_experience?: number | null;
  languages?: string[] | null;
  consultation_fee?: number | null;
  rating?: number;
  total_reviews?: number;
  education?: CounselorEducation[] | null;
  certifications?: CounselorCertification[] | null;
}

export interface AppointmentType {
  id: number;
  name: string;
  duration_minutes: number;
  description: string | null;
}

export interface Appointment {
  id: number;
  user_id: number;
  counselor_id: number;
  appointment_type_id: number;
  appointment_datetime: string; // ISO 8601
  notes: string | null;
  status: 'scheduled' | 'completed' | 'cancelled' | 'moved' | 'no_show';
  created_at: string;
  updated_at: string;
  counselor: Counselor;
  appointment_type: AppointmentType;
}

export interface AppointmentStats {
  total_appointments: number;
  upcoming_count: number;
  completed_count: number;
  cancelled_count: number;
  moved_count: number;
  no_show_count: number;
}

export interface CreateAppointmentData {
  counselor_id: number;
  appointment_type_id: number;
  appointment_datetime: string; // ISO 8601
  notes?: string;
  status?: 'scheduled' | 'completed' | 'cancelled' | 'moved' | 'no_show';
}

export interface UpdateAppointmentData {
  appointment_datetime?: string;
  notes?: string;
  status?: 'scheduled' | 'completed' | 'cancelled' | 'moved' | 'no_show';
}

export interface GetMyAppointmentsParams {
  status_filter?: string;
  upcoming_only?: boolean;
  past_only?: boolean;
  limit?: number;
  offset?: number;
}

export interface Education {
  degree: string;
  institution: string;
  year?: number;
  field_of_study?: string;
}

export interface Certification {
  name: string;
  issuing_organization: string;
  year?: number;
  expiry_date?: string;
}

export interface AvailabilitySchedule {
  day: string;
  start_time: string;
  end_time: string;
  is_available?: boolean;
}

export interface TimeSlot {
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  hour: number; // 0-23
  available: boolean;
}

export interface CounselorUser {
  id: number;
  email?: string;
  name?: string;
  avatar_url?: string;
  created_at: string;
}

export interface CounselorCreate {
  user_id: number;
  name: string;
  specialization?: string;
  image_url?: string;
  is_available?: boolean;
  bio?: string;
  years_of_experience?: number;
  languages?: string[];
  consultation_fee?: number;
  education?: Education[];
  certifications?: Certification[];
  availability_schedule?: AvailabilitySchedule[];
}

export interface CounselorUpdate {
  name?: string;
  specialization?: string;
  image_url?: string;
  is_available?: boolean;
  bio?: string;
  years_of_experience?: number;
  languages?: string[];
  consultation_fee?: number;
  education?: Education[];
  certifications?: Certification[];
  availability_schedule?: AvailabilitySchedule[];
}

export interface CounselorResponse {
  id: number;
  user_id?: number;
  name: string;
  specialization?: string;
  image_url?: string;
  is_available: boolean;
  bio?: string;
  years_of_experience?: number;
  languages?: string[];
  consultation_fee?: number;
  education?: Education[];
  certifications?: Certification[];
  availability_schedule?: AvailabilitySchedule[];
  rating: number;
  total_reviews: number;
  created_at: string;
  updated_at: string;
  user?: {
    id: number;
    email: string;
    role: string;
    full_name?: string;
  };
}

export interface CounselorListResponse {
  counselors: CounselorResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CounselorStats {
  total_appointments: number;
  upcoming_appointments: number;
  completed_appointments: number;
  cancelled_appointments: number;
  total_patients: number;
  average_rating: number;
  total_reviews: number;
}

export interface CounselorDashboardStats {
  profile_completion_percentage: number;
  this_week_appointments: number;
  upcoming_appointments: number;
  total_revenue: number;
  average_rating: number;
  total_reviews: number;
  total_patients: number;
  total_completed_appointments: number;
}
