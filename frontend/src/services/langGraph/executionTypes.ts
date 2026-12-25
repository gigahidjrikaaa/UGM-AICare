/**
 * Risk assessment output from STA (Safety Triage Agent)
 */
export interface RiskAssessment {
  risk_level: number; // 0-3 (low, moderate, high, critical)
  risk_score: number; // 0.0-1.0 normalized score
  severity: 'low' | 'moderate' | 'high' | 'critical';
  intent: string;
  next_step: 'tca' | 'cma' | 'end';
}

export interface STAGraphRequest {
  user_id: number;
  session_id: string;
  user_hash: string;
  message: string;
  conversation_id?: number;
}

export interface STAGraphResponse {
  success: boolean;
  execution_id: string;
  execution_path: string[];
  risk_assessment: RiskAssessment;
  triage_assessment_id?: number;
  errors: string[];
  execution_time_ms?: number;
}

export interface CMAGraphRequest {
  user_id: number;
  session_id: string;
  user_hash: string;
  severity: 'critical' | 'high' | 'moderate' | 'low';
  message: string;
  intent: string;
  risk_level: number;
}

export interface CMAGraphResponse {
  success: boolean;
  execution_id: string;
  execution_path: string[];
  case_id: string;
  sla_breach_at: string;
  assigned_counselor_id?: number;
  errors: string[];
  execution_time_ms?: number;
}

export interface TCAGraphRequest {
  user_id: number;
  session_id: string;
  user_hash: string;
  severity: 'low' | 'moderate' | 'high' | 'critical';
  intent: string;
  risk_level: number;
  message: string;
}

export interface TCAGraphResponse {
  success: boolean;
  execution_id: string;
  execution_path: string[];
  intervention_type: 'calm_down' | 'break_down_problem' | 'general_coping';
  intervention_plan: {
    plan_steps: Array<{ title: string; description: string }>;
    resource_cards: Array<{ title: string; url: string; description: string }>;
    next_check_in: { timeframe: string; method: string };
  };
  intervention_plan_id?: number;
  errors: string[];
  execution_time_ms?: number;
}

export interface OrchestratorGraphRequest {
  user_id: number;
  session_id: string;
  user_hash: string;
  intent: string;
  message?: string;
  payload?: Record<string, unknown>;
}

export interface OrchestratorGraphResponse {
  success: boolean;
  execution_id: string;
  execution_path: string[];
  routed_to: string;
  agent_response?: Record<string, unknown>;
  errors: string[];
  execution_time_ms?: number;
}

export interface IAGraphRequest {
  query_name: string;
  filters?: {
    start_date?: string;
    end_date?: string;
    severity?: string;
    counselor_id?: number;
  };
  requester_role: 'admin' | 'counselor';
}

export interface IAGraphResponse {
  success: boolean;
  execution_id: string;
  execution_path: string[];
  query_name: string;
  result: {
    data: Record<string, unknown>[];
    k_anonymity_satisfied: boolean;
    differential_privacy_budget_used: number;
    total_records_anonymized: number;
  };
  summary?: string;
  recommendations?: Array<{
    recommendation: string;
    priority: string;
    action: string;
  }>;
  privacy_metadata: {
    k_value: number;
    epsilon_used: number;
    delta_used: number;
  };
  errors: string[];
  execution_time_ms?: number;
}

export interface GraphHealthResponse {
  graph_name: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  last_execution?: string;
  error_rate_percent: number;
  avg_execution_time_ms: number;
  total_executions_24h: number;
}
