import type React from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  Cpu,
  Info,
  Sparkles,
  XCircle,
  Zap,
} from 'lucide-react';
import type { ActivityType } from '@/types/activity';

export const AGENT_COLORS: Record<string, string> = {
  STA: 'bg-[#E88D72]/13 text-[#E88D72] border-[#E88D72]/32',
  TCA: 'bg-[#8BB8E8]/12 text-[#8BB8E8] border-[#8BB8E8]/28',
  CMA: 'bg-[#FFCA40]/12 text-[#FFCA40] border-[#FFCA40]/30',
  IA: 'bg-[#8BB8E8]/12 text-[#8BB8E8] border-[#8BB8E8]/28',
  AIKA: 'bg-[#6EC4A7]/12 text-[#6EC4A7] border-[#6EC4A7]/30',
  Aika: 'bg-[#6EC4A7]/12 text-[#6EC4A7] border-[#6EC4A7]/30',
};

export const EVENT_CONFIG: Record<ActivityType, { icon: React.ElementType; color: string }> = {
  agent_start: { icon: Activity, color: 'text-[#8BB8E8]' },
  agent_complete: { icon: CheckCircle, color: 'text-[#6EC4A7]' },
  agent_error: { icon: XCircle, color: 'text-[#E88D72]' },
  node_start: { icon: Sparkles, color: 'text-[#8BB8E8]' },
  node_complete: { icon: CheckCircle, color: 'text-[#6EC4A7]' },
  routing_decision: { icon: Info, color: 'text-[#FFCA40]' },
  risk_assessment: { icon: AlertTriangle, color: 'text-[#E88D72]' },
  intervention_created: { icon: Sparkles, color: 'text-[#6EC4A7]' },
  case_created: { icon: AlertTriangle, color: 'text-[#E88D72]' },
  llm_call: { icon: Cpu, color: 'text-[#8BB8E8]' },
  tool_start: { icon: Zap, color: 'text-[#8BB8E8]' },
  tool_use: { icon: Zap, color: 'text-[#FFCA40]' },
  tool_end: { icon: CheckCircle, color: 'text-[#6EC4A7]' },
  reasoning_trace: { icon: Cpu, color: 'text-[#FFCA40]' },
  info: { icon: Info, color: 'text-slate-300' },
  warning: { icon: AlertTriangle, color: 'text-[#FFCA40]' },
};

export function formatTime(timestamp: string): string {
  try {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return timestamp;
  }
}

export function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return '-';
  if (ms < 1) return '<1ms';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function safeJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}
