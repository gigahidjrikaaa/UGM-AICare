export interface CaseStats {
  total_cases: number;
  open_cases: number;
  in_progress_cases: number;
  closed_cases: number;
  critical_cases: number;
  high_priority_cases: number;
}

export interface TodayAppointment {
  id: number;
  appointment_datetime: string;
  duration_minutes: number;
  status: string;
  notes?: string;
  user: {
    name?: string;
    email?: string;
  };
}

export interface ProgressItem {
  user_hash: string;
  active_cases: number;
  trend: 'improving' | 'stable' | 'declining';
  goal_completion: number;
  last_assessment?: string | null;
}

export interface ProgressResponse {
  items: ProgressItem[];
}

export interface UnreadAlertStats {
  total_unread: number;
}

export interface TrendSummary {
  improving: number;
  stable: number;
  declining: number;
  activePatients: number;
}
