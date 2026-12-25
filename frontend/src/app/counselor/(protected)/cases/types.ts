export interface Case {
  id: string;
  user_hash: string;
  severity: 'low' | 'med' | 'high' | 'critical';
  status: 'new' | 'in_progress' | 'waiting' | 'closed' | 'resolved';
  created_at: string;
  updated_at: string;
  assigned_to?: string;
  session_id?: string | null;
  summary_redacted?: string;
  sla_breach_at?: string;
  user_email?: string;
  user_phone?: string;
  telegram_username?: string;
  resolution_notes?: string | null;
  resolved_at?: string | null;
}

export interface CaseAssessmentsResponse {
  case_id: string;
  session_id: string | null;
  user_hash: string;
  screening_profile: {
    overall_risk: string;
    requires_attention: boolean;
    primary_concerns: string[];
    protective_factors: string[];
    updated_at: string | null;
  } | null;
  triage_assessments: Array<{
    id: number;
    risk_score: number;
    confidence_score: number;
    severity_level: string;
    recommended_action: string | null;
    intent: string | null;
    next_step: string | null;
    risk_factors: string[] | null;
    diagnostic_notes_redacted: string | null;
    created_at: string | null;
  }>;
}

export interface CaseStatusUpdateResponse {
  case_id: string;
  status: string;
  message: string;
  case_attestation?: {
    record_id: number;
    autopilot_action_id: number;
    schema: string;
    decision: 'accepted' | 'rejected';
    severity: string;
  };
}

export interface CaseLatestAttestationResponse {
  found: boolean;
  record_id?: number;
  status?: string;
  schema?: string;
  attestation_type?: string;
  decision?: string;
  feedback_redacted?: string;
  tx_hash?: string;
  chain_id?: number;
  autopilot_action_id?: number;
  created_at?: string;
  processed_at?: string;
}

export interface CaseQueueCounts {
  intake: number;
  active: number;
  waiting: number;
  resolved: number;
  closed: number;
  highRiskActive: number;
}
