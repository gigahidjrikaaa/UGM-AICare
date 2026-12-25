import type { Appointment, InterventionPlan, Message } from '@/types/chat';

export interface ToolActivityLog {
  id: string;
  type: 'tool_start' | 'tool_end' | 'tool_use' | 'status';
  tool?: string;
  tools?: string[];
  message?: string;
  timestamp: string;
}

export interface ProactiveSeedMessage {
  id: string;
  content: string;
  session_id: string;
  source: string;
  created_at?: string | null;
}

export interface UseAikaChatOptions {
  sessionId: string;
  showAgentActivity?: boolean;
  showRiskIndicators?: boolean;
  preferredModel?: string;
  onToolActivity?: (activity: ToolActivityLog) => void;
  /** Aika-initiated messages (plan follow-ups) awaiting display in this thread. */
  proactiveMessages?: ProactiveSeedMessage[];
  /** Called once per proactive message after it is rendered (server mark-read). */
  onProactiveConsumed?: (messageId: string) => void;
}

export interface StreamAccumulators {
  streamedBubbleId: string | null;
  streamedAccumulatedText: string;
  hasStreamedPartials: boolean;
  interventionPlan: InterventionPlan | null;
  appointment: Appointment | null;
  agentActivity: Message['agentActivity'] | null;
}
