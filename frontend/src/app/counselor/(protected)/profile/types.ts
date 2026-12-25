// Matches backend CounselorResponse (app/schemas/counselor.py).
export interface EducationEntry {
  degree: string;
  institution: string;
  year?: number;
  field_of_study?: string;
}

export interface CertificationEntry {
  name: string;
  issuing_organization: string;
  year?: number;
  expiry_date?: string;
}

export interface ScheduleSlot {
  day: string;
  start_time: string;
  end_time: string;
  is_available?: boolean;
}

export interface CounselorProfile {
  id: number;
  user_id?: number | null;
  name: string;
  specialization?: string | null;
  image_url?: string | null;
  is_available: boolean;
  bio?: string | null;
  years_of_experience?: number | null;
  languages?: string[] | null;
  consultation_fee?: number | null;
  rating: number;
  total_reviews: number;
  education?: EducationEntry[] | null;
  certifications?: CertificationEntry[] | null;
  availability_schedule?: ScheduleSlot[] | null;
  created_at: string;
  updated_at: string;
  user?: {
    id: number;
    email: string;
    name?: string | null;
    role: string;
    is_active: boolean;
  } | null;
}

export interface CaseStats {
  total_cases: number;
  open_cases: number;
  in_progress_cases: number;
  closed_cases: number;
}
