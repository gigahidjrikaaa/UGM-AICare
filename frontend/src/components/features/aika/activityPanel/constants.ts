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
  STA: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  TCA: 'bg-green-500/20 text-green-400 border-green-500/30',
  CMA: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  IA: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  AIKA: 'bg-ugm-gold/20 text-ugm-gold border-ugm-gold/30',
  Aika: 'bg-ugm-gold/20 text-ugm-gold border-ugm-gold/30',
};

export const EVENT_CONFIG: Record<ActivityType, { icon: React.ElementType; color: string }> = {
  agent_start: { icon: Activity, color: 'text-blue-400' },
  agent_complete: { icon: CheckCircle, color: 'text-green-400' },
  agent_error: { icon: XCircle, color: 'text-red-400' },
  node_start: { icon: Sparkles, color: 'text-cyan-400' },
  node_complete: { icon: CheckCircle, color: 'text-cyan-400' },
  routing_decision: { icon: Info, color: 'text-purple-400' },
  risk_assessment: { icon: AlertTriangle, color: 'text-orange-400' },
  intervention_created: { icon: Sparkles, color: 'text-green-400' },
  case_created: { icon: AlertTriangle, color: 'text-red-400' },
  llm_call: { icon: Cpu, color: 'text-indigo-400' },
  tool_start: { icon: Zap, color: 'text-blue-400' },
  tool_use: { icon: Zap, color: 'text-ugm-gold' },
  tool_end: { icon: CheckCircle, color: 'text-green-400' },
  reasoning_trace: { icon: Cpu, color: 'text-ugm-gold' },
  info: { icon: Info, color: 'text-gray-300' },
  warning: { icon: AlertTriangle, color: 'text-yellow-400' },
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
