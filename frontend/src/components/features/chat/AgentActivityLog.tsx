'use client';

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Brain,
  Activity,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';

interface AgentActivityLogProps {
  agentActivity: {
    execution_path: string[];
    agents_invoked: string[];
    intent: string;
    intent_confidence: number;
    needs_agents: boolean;
    agent_reasoning: string;
    response_source: string;
    processing_time_ms: number;
    risk_level?: string;
    risk_score?: number;
  };
}

const AGENT_LABELS: Record<string, string> = {
  STA: 'Suicide & Threat Assessment',
  TCA: 'Support & Care Agent',
  CMA: 'Case Management Agent',
};

const INTENT_LABELS: Record<
  string,
  { label: string; icon: React.ReactNode; color: string }
> = {
  emotional_support: {
    label: 'Dukungan Emosional',
    icon: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
    color: 'text-[#6EC4A7]',
  },
  crisis_detection: {
    label: 'Deteksi Krisis',
    icon: <AlertTriangle className="h-4 w-4" aria-hidden="true" />,
    color: 'text-[#E88D72]',
  },
  information_query: {
    label: 'Pertanyaan Informasi',
    icon: <Brain className="h-4 w-4" aria-hidden="true" />,
    color: 'text-[#8BB8E8]',
  },
  casual_conversation: {
    label: 'Obrolan Santai',
    icon: <Activity className="h-4 w-4" aria-hidden="true" />,
    color: 'text-slate-300',
  },
  unknown: {
    label: 'Tidak Diketahui',
    icon: <Brain className="h-4 w-4" aria-hidden="true" />,
    color: 'text-slate-400',
  },
};

const RISK_LEVEL_COLORS: Record<string, string> = {
  critical: 'border-[#E88D72]/40 bg-[#E88D72]/15 text-[#F7C6B6]',
  high: 'border-[#E88D72]/35 bg-[#E88D72]/13 text-[#E88D72]',
  medium: 'border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]',
  moderate: 'border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]',
  low: 'border-[#6EC4A7]/30 bg-[#6EC4A7]/12 text-[#6EC4A7]',
  minimal: 'border-white/10 bg-white/[0.04] text-slate-300',
  unknown: 'border-white/10 bg-white/[0.04] text-slate-400',
};

export function AgentActivityLog({ agentActivity }: AgentActivityLogProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const intentInfo = INTENT_LABELS[agentActivity.intent] || INTENT_LABELS.unknown;
  const confidencePercent = Math.round(agentActivity.intent_confidence * 100);
  const processingSeconds = (agentActivity.processing_time_ms / 1000).toFixed(2);
  const clampedRiskRatio =
    agentActivity.risk_score !== undefined
      ? Math.max(0, Math.min(1, agentActivity.risk_score))
      : 0;
  const riskPercent = (clampedRiskRatio * 100).toFixed(1);

  return (
    <div className="mb-3 overflow-hidden rounded-2xl border border-white/10 bg-[#04112E]/95">
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left ${SANCTUARY_MOTION.control} ${FOCUS_RING} [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.04]`}
        aria-expanded={isExpanded}
        aria-label={
          isExpanded
            ? 'Sembunyikan log aktivitas agen'
            : 'Tampilkan log aktivitas agen'
        }
      >
        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-[#FFCA40]/25 bg-[#FFCA40]/12 p-2">
            <Activity className="h-4 w-4 text-[#FFCA40]" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-[#F8FAFC]">
              Log Aktivitas Agen
            </span>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="flex items-center gap-1 font-mono tabular-nums">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {processingSeconds}s
              </span>
              {agentActivity.agents_invoked.length > 0 && (
                <span className="rounded-lg border border-[#8BB8E8]/28 bg-[#8BB8E8]/12 px-2 py-0.5 text-[11px] text-[#8BB8E8]">
                  {agentActivity.agents_invoked.length} agen aktif
                </span>
              )}
              {agentActivity.risk_level && (
                <span
                  className={`rounded-lg border px-2 py-0.5 text-[11px] font-medium ${
                    RISK_LEVEL_COLORS[agentActivity.risk_level] ||
                    RISK_LEVEL_COLORS.unknown
                  }`}
                >
                  Risk: {agentActivity.risk_level.toUpperCase()}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="shrink-0 text-slate-400">
          {isExpanded ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="space-y-4 border-t border-white/10 bg-[#021029]/60 px-4 py-4">
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-300">Keputusan Aika</h4>
            <div className="flex items-start gap-3 rounded-xl bg-[#04112E]/90 p-3">
              <div className={`mt-0.5 shrink-0 ${intentInfo.color}`}>
                {intentInfo.icon}
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-[#F8FAFC]">
                    {intentInfo.label}
                  </span>
                  <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] tabular-nums text-slate-300">
                    {confidencePercent}% yakin
                  </span>
                </div>
                {agentActivity.agent_reasoning && (
                  <p className="text-xs leading-relaxed text-slate-300">
                    {agentActivity.agent_reasoning}
                  </p>
                )}
              </div>
            </div>
          </div>

          {agentActivity.agents_invoked.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-300">
                Agen yang Dipanggil
              </h4>
              <div className="flex flex-wrap gap-2">
                {agentActivity.agents_invoked.map((agent, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-1.5 rounded-lg border border-[#FFCA40]/30 bg-[#FFCA40]/12 px-2.5 py-1.5"
                  >
                    <Zap className="h-3.5 w-3.5 text-[#FFCA40]" aria-hidden="true" />
                    <span className="text-xs font-medium text-[#FFCA40]">
                      {AGENT_LABELS[agent] || agent}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {agentActivity.risk_level && agentActivity.risk_score !== undefined && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-300">
                Penilaian Risiko (STA)
              </h4>
              <div className="space-y-2 rounded-xl bg-[#04112E]/90 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Tingkat Risiko</span>
                  <span
                    className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${
                      RISK_LEVEL_COLORS[agentActivity.risk_level] ||
                      RISK_LEVEL_COLORS.unknown
                    }`}
                  >
                    {agentActivity.risk_level.toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Skor Risiko</span>
                  <span className="font-mono text-xs font-medium tabular-nums text-[#F8FAFC]">
                    {riskPercent}%
                  </span>
                </div>
                <div
                  className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/10"
                  role="progressbar"
                  aria-valuenow={Math.round(clampedRiskRatio * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Skor risiko: ${riskPercent}%`}
                >
                  <div
                    style={{ transform: `scaleX(${clampedRiskRatio})` }}
                    className={`h-full w-full origin-left rounded-full transition-transform duration-350 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
                      agentActivity.risk_level === 'critical' ||
                      agentActivity.risk_level === 'high'
                        ? 'bg-[#E88D72]'
                        : agentActivity.risk_level === 'medium' ||
                            agentActivity.risk_level === 'moderate'
                          ? 'bg-[#FFCA40]'
                          : 'bg-[#6EC4A7]'
                    }`}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-300">Jalur Eksekusi</h4>
            <div className="flex flex-wrap items-center gap-1.5">
              {agentActivity.execution_path.map((node, idx) => (
                <React.Fragment key={idx}>
                  <span className="rounded-lg border border-white/10 bg-[#04112E] px-2 py-1 font-mono text-[11px] text-slate-200">
                    {node}
                  </span>
                  {idx < agentActivity.execution_path.length - 1 && (
                    <span className="text-slate-500" aria-hidden="true">
                      →
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#04112E]/90 px-3 py-2">
            <span className="text-xs text-slate-400">Sumber Respons</span>
            <span className="rounded-lg border border-[#8BB8E8]/28 bg-[#8BB8E8]/12 px-2.5 py-1 text-[11px] font-medium text-[#8BB8E8]">
              {agentActivity.response_source === 'aika_direct'
                ? 'Aika Direct'
                : 'Sintesis Agen'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
