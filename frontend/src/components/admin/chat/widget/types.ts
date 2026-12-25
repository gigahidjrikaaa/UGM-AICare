export interface AdminInterventionPlan {
  immediate_actions?: unknown;
  priority?: string;
  [key: string]: unknown;
}

export interface AdminAppointmentData {
  counselor?: { full_name?: string };
  appointment_datetime?: string;
  status?: string;
  [key: string]: unknown;
}

export interface AdminChatMetrics {
  response_source?: string;
  processing_time_ms?: number;
  tool_calls?: Array<Record<string, unknown>>;
  risk_level?: string;
  risk_score?: number;
  [key: string]: unknown;
}

export interface OrchestrateChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  ts: string;
  correlationId?: string;
  resolvedAgent?: string;
  agentsInvoked?: string[];
  riskLevel?: string;
  riskScore?: number;
  interventionPlan?: AdminInterventionPlan;
  appointment?: AdminAppointmentData;
  metrics?: AdminChatMetrics;
  pending?: boolean;
  thinkingStatus?: string;
}

export interface StreamEvent {
  type:
    | 'thinking'
    | 'status'
    | 'agent'
    | 'intervention_plan'
    | 'appointment'
    | 'agent_activity'
    | 'complete'
    | 'error';
  message?: string;
  node?: string;
  agent?: string;
  name?: string;
  description?: string;
  data?: Record<string, unknown>;
  response?: string;
  metadata?: Record<string, unknown>;
  error?: string;
}

export interface ActiveAgentInfo {
  agent: string;
  name: string;
  description: string;
}

export const pillColor: Record<string, string> = {
  triage: 'bg-[#FFCA40]/20 text-[#FFCA40] border border-[#FFCA40]/40',
  analytics: 'bg-blue-500/20 text-blue-300 border border-blue-400/40',
  intervention: 'bg-green-500/20 text-green-300 border border-green-400/40',
  aika: 'bg-purple-500/20 text-purple-300 border border-purple-400/40',
  STA: 'bg-red-500/20 text-red-300 border border-red-400/40',
  TCA: 'bg-green-500/20 text-green-300 border border-green-400/40',
  CMA: 'bg-blue-500/20 text-blue-300 border border-blue-400/40',
  IA: 'bg-yellow-500/20 text-yellow-300 border border-yellow-400/40',
};

export const riskLevelColors: Record<string, { bg: string; text: string; icon: string }> = {
  none: { bg: 'bg-green-500/20', text: 'text-green-300', icon: '✓' },
  low: { bg: 'bg-green-500/20', text: 'text-green-300', icon: '✓' },
  moderate: { bg: 'bg-yellow-500/20', text: 'text-yellow-300', icon: '⚠' },
  high: { bg: 'bg-orange-500/20', text: 'text-orange-300', icon: '⚠' },
  critical: { bg: 'bg-red-500/20', text: 'text-red-300', icon: '🚨' },
};

export function getCookieValue(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(';').shift();
  return undefined;
}
