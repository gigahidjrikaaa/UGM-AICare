export interface AikaMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

export interface AikaRiskAssessment {
  risk_level: 'low' | 'moderate' | 'high' | 'critical';
  risk_score: number;
  confidence: number;
  risk_factors: string[];
}

export interface AikaMetadata {
  session_id: string;
  user_role: 'user' | 'admin' | 'counselor' | 'peer_supporter';
  intent: string;
  agents_invoked: string[]; // e.g., ["STA", "TCA"]
  actions_taken: string[]; // e.g., ["assess_risk", "provide_cbt_support"]
  processing_time_ms: number;
  risk_assessment?: AikaRiskAssessment;
  escalation_triggered: boolean;
  case_id?: string; // If case was created
  activity_logs?: unknown[]; // Detailed execution logs from LangGraph

  // Monitoring: per-user-prompt LLM usage (includes tool-call followups)
  llm_prompt_id?: string;
  llm_request_count?: number;
  llm_requests_by_model?: Record<string, number>;
  tools_used?: string[];

  // Fallback signalling — present when the response was produced by an error-recovery branch.
  is_fallback?: boolean;
  fallback_type?: 'rate_limit' | 'model_error';
  /** Suggested client-side cooldown in milliseconds before retrying. */
  retry_after_ms?: number;
}

export interface AikaResponse {
  success: boolean;
  response: string;
  metadata: AikaMetadata;
  error?: string;
  /** True when the response came from an error-recovery branch (rate-limit or model error). */
  isFallback?: boolean;
}

export interface AikaRequest {
  user_id: number;
  role: 'user' | 'admin' | 'counselor' | 'peer_supporter';
  message: string;
  conversation_history: AikaMessage[];
  preferred_model?: string;
  session_id?: string;
}

export interface ToolEvent {
  type: 'tool_start' | 'tool_end' | 'tool_use';
  tool?: string;
  tools?: string[];
  timestamp: string;
}

export interface ReasoningTrace {
  id: string;
  stage: string;
  summary: string;
  sourceNode: string;
  timestamp: string;
  intent?: string;
  confidence?: number;
  needsAgents?: boolean;
  riskLevel?: string;
}

export interface UseAikaOptions {
  onAgentActivity?: (agents: string[]) => void;
  onRiskDetected?: (assessment: AikaRiskAssessment) => void;
  onEscalation?: (caseId: string) => void;
  onPartialResponse?: (text: string) => void;
  onAgentActivityData?: (activity: Record<string, unknown>) => void;
  onInterventionPlan?: (plan: Record<string, unknown>) => void;
  onAppointment?: (appointment: Record<string, unknown>) => void;
  onToolEvent?: (event: ToolEvent) => void;
  onStatusUpdate?: (message: string) => void;
  onReasoning?: (trace: ReasoningTrace) => void;
  showToasts?: boolean;
}

export type AikaStreamEventType =
  | 'agent'
  | 'tool_start'
  | 'tool_end'
  | 'tool_use'
  | 'text_chunk'
  | 'status'
  | 'thinking'
  | 'reasoning'
  | 'agent_activity'
  | 'intervention_plan'
  | 'appointment'
  | 'complete'
  | 'error';

export interface AikaStreamEventPayload {
  type: AikaStreamEventType;
  agent?: string;
  tool?: string;
  tools?: string[];
  text?: string;
  message?: string;
  data?: Record<string, unknown>;
  response?: string;
  metadata?: Record<string, unknown>;
  error?: string;
}
