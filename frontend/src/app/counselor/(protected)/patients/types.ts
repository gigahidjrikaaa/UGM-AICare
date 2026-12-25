export interface CaseItem {
  id: string;
  user_hash: string;
  severity: 'low' | 'med' | 'high' | 'critical';
  status: 'new' | 'in_progress' | 'waiting' | 'resolved' | 'closed';
  created_at: string;
  updated_at: string;
  assigned_to?: string;
  summary_redacted?: string;
  user_email?: string;
  user_phone?: string;
  telegram_username?: string;
}

export interface Patient {
  user_hash: string;
  user_email?: string;
  user_phone?: string;
  telegram_username?: string;
  first_case_date: string;
  last_case_date: string;
  total_cases: number;
  active_cases: number;
  closed_cases: number;
  highest_severity: 'low' | 'med' | 'high' | 'critical';
  status: 'active' | 'inactive' | 'discharged';
}
