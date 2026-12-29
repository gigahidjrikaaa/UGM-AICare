/**
 * Aika UI Components
 *
 * Reusable components for displaying Aika Meta-Agent activity,
 * risk assessments, and escalation notifications.
 */

import React from 'react';
import { motion } from 'framer-motion';
import { Brain, AlertTriangle, CheckCircle, Activity, Cpu, X } from 'lucide-react';
import { FOCUS_RING, SANCTUARY_EASING, SANCTUARY_MOTION } from '@/lib/designSystem';
import type { AikaRiskAssessment, AikaMetadata } from '@/hooks/useAika';

interface AgentActivityBadgeProps {
  agents: string[];
  processingTime?: number;
}

export function AgentActivityBadge({ agents, processingTime }: AgentActivityBadgeProps) {
  if (agents.length === 0) return null;

  const agentNames: Record<string, string> = {
    STA: 'Safety',
    TCA: 'Support',
    CMA: 'Service',
    IA: 'Insights',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: SANCTUARY_EASING }}
      className="inline-flex items-center gap-2 rounded-lg border border-[#8BB8E8]/28 bg-[#8BB8E8]/12 px-2.5 py-1 text-xs text-[#8BB8E8]"
    >
      <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Consulted: {agents.map((a) => agentNames[a] || a).join(', ')}</span>
      {processingTime !== undefined && (
        <span className="font-mono tabular-nums text-slate-300">
          • {processingTime}ms
        </span>
      )}
    </motion.div>
  );
}

interface RiskLevelIndicatorProps {
  assessment: AikaRiskAssessment;
  showFactors?: boolean;
}

export function RiskLevelIndicator({
  assessment,
  showFactors = false,
}: RiskLevelIndicatorProps) {
  const { risk_level, confidence, risk_factors } = assessment;

  const riskConfig = {
    critical: {
      label: 'Risiko Kritis',
      color: 'text-[#F7C6B6]',
      iconColor: 'text-[#E88D72]',
      bg: 'bg-[#E88D72]/13',
      border: 'border-[#E88D72]/40',
      icon: AlertTriangle,
      urgent: true,
    },
    high: {
      label: 'Risiko Tinggi',
      color: 'text-[#F7C6B6]',
      iconColor: 'text-[#E88D72]',
      bg: 'bg-[#E88D72]/13',
      border: 'border-[#E88D72]/35',
      icon: AlertTriangle,
      urgent: true,
    },
    moderate: {
      label: 'Risiko Sedang',
      color: 'text-[#FFCA40]',
      iconColor: 'text-[#FFCA40]',
      bg: 'bg-[#FFCA40]/12',
      border: 'border-[#FFCA40]/30',
      icon: AlertTriangle,
      urgent: false,
    },
    low: {
      label: 'Risiko Rendah',
      color: 'text-[#B8E6D6]',
      iconColor: 'text-[#6EC4A7]',
      bg: 'bg-[#6EC4A7]/12',
      border: 'border-[#6EC4A7]/30',
      icon: CheckCircle,
      urgent: false,
    },
  };

  const config = riskConfig[risk_level] || riskConfig.low;
  const Icon = config.icon;

  return (
    <motion.div
      role={config.urgent ? 'alert' : 'status'}
      aria-live={config.urgent ? 'assertive' : 'polite'}
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: SANCTUARY_EASING }}
      className={`space-y-2 rounded-xl border p-3.5 ${config.border} ${config.bg}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Icon className={`h-4 w-4 shrink-0 ${config.iconColor}`} aria-hidden="true" />
        <span className={`text-sm font-semibold ${config.color}`}>
          {config.label}
        </span>
        <span className="font-mono text-xs tabular-nums text-slate-300">
          ({Math.round(confidence * 100)}%)
        </span>
      </div>

      {showFactors && risk_factors.length > 0 && (
        <div className="space-y-1 text-xs text-slate-200">
          <div className="font-medium text-[#EFE6D5]">Faktor yang terdeteksi:</div>
          <ul className="list-inside list-disc space-y-0.5 pl-1 leading-relaxed text-slate-300">
            {risk_factors.map((factor, idx) => (
              <li key={idx}>{factor}</li>
            ))}
          </ul>
        </div>
      )}
    </motion.div>
  );
}

interface EscalationNotificationProps {
  caseId: string;
  onDismiss?: () => void;
}

export function EscalationNotification({
  caseId,
  onDismiss,
}: EscalationNotificationProps) {
  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: SANCTUARY_EASING }}
      className="rounded-xl border border-[#6EC4A7]/30 bg-[#6EC4A7]/12 p-4"
    >
      <div className="flex items-start gap-3">
        <CheckCircle
          className="mt-0.5 h-5 w-5 shrink-0 text-[#6EC4A7]"
          aria-hidden="true"
        />
        <div className="flex-1 space-y-1">
          <h4 className="text-sm font-semibold text-[#B8E6D6]">
            Kasus Telah Diteruskan
          </h4>
          <p className="text-xs leading-relaxed text-slate-200">
            Tim konselor profesional kami telah diberi tahu dan akan segera menghubungimu.
            Keselamatanmu adalah prioritas kami.
          </p>
          <div className="font-mono text-[11px] tabular-nums text-slate-400">
            Case ID: {caseId.slice(0, 8)}...
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className={`flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 ${SANCTUARY_MOTION.control} ${FOCUS_RING} [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white`}
            aria-label="Tutup pemberitahuan"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </motion.div>
  );
}

export function AikaAvatar() {
  return (
    <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#6EC4A7]/35 bg-[#04112E]">
      <Brain className="h-4 w-4 text-[#6EC4A7]" aria-hidden="true" />
      <span
        className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#001D58] bg-[#6EC4A7]"
        aria-hidden="true"
      />
    </div>
  );
}

export function AikaPoweredBadge() {
  return (
    <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
      <Brain className="h-3.5 w-3.5 text-[#6EC4A7]" aria-hidden="true" />
      <span>Ditenagai oleh Aika</span>
    </div>
  );
}

interface MetadataDisplayProps {
  metadata: AikaMetadata;
}

export function MetadataDisplay({ metadata }: MetadataDisplayProps) {
  const hasMonitoring =
    typeof metadata.llm_request_count === 'number' ||
    (metadata.llm_requests_by_model &&
      Object.keys(metadata.llm_requests_by_model).length > 0) ||
    (metadata.tools_used && metadata.tools_used.length > 0) ||
    typeof metadata.llm_prompt_id === 'string';

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: SANCTUARY_EASING }}
      className="mt-2 rounded-xl border border-white/10 bg-[#04112E]/90 p-4 text-xs"
    >
      <div className="mb-3 flex items-center gap-2 border-b border-white/10 pb-2">
        <Cpu className="h-4 w-4 text-[#8BB8E8]" aria-hidden="true" />
        <span className="font-semibold text-[#F8FAFC]">Detail Teknis</span>
        <span className="ml-auto font-mono text-[10px] tabular-nums text-slate-400">
          {metadata.processing_time_ms}ms
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
        <div className="text-slate-400">Session</div>
        <div
          className="truncate font-mono text-[10px] tabular-nums text-slate-200"
          title={metadata.session_id}
        >
          {metadata.session_id.slice(0, 20)}...
        </div>

        <div className="text-slate-400">User Role</div>
        <div className="capitalize text-slate-200">{metadata.user_role}</div>

        <div className="text-slate-400">Intent</div>
        <div className="text-slate-200">{metadata.intent}</div>

        <div className="text-slate-400">Agents</div>
        <div className="flex flex-wrap gap-1">
          {metadata.agents_invoked.length > 0 ? (
            metadata.agents_invoked.map((agent) => (
              <span
                key={agent}
                className="rounded-lg border border-[#FFCA40]/30 bg-[#FFCA40]/12 px-1.5 py-0.5 text-[10px] font-medium text-[#FFCA40]"
              >
                {agent}
              </span>
            ))
          ) : (
            <span className="text-slate-400">None</span>
          )}
        </div>

        <div className="text-slate-400">Actions</div>
        <div className="flex flex-wrap gap-1">
          {metadata.actions_taken.length > 0 ? (
            metadata.actions_taken.map((action, i) => (
              <span
                key={i}
                className="rounded-lg border border-[#8BB8E8]/28 bg-[#8BB8E8]/12 px-1.5 py-0.5 text-[10px] text-[#8BB8E8]"
              >
                {action}
              </span>
            ))
          ) : (
            <span className="text-slate-400">None</span>
          )}
        </div>

        {hasMonitoring && (
          <>
            <div className="col-span-2 mt-1 border-t border-white/10 pt-2" />

            <div className="text-slate-400">LLM Requests</div>
            <div className="font-mono tabular-nums text-slate-200">
              {typeof metadata.llm_request_count === 'number'
                ? metadata.llm_request_count
                : '—'}
            </div>

            <div className="text-slate-400">By Model</div>
            <div className="text-slate-200">
              {metadata.llm_requests_by_model &&
              Object.keys(metadata.llm_requests_by_model).length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {Object.entries(metadata.llm_requests_by_model).map(
                    ([model, count]) => (
                      <span
                        key={model}
                        className="rounded-lg border border-white/10 bg-[#021029] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-slate-200"
                        title={model}
                      >
                        {model}: {count}
                      </span>
                    ),
                  )}
                </div>
              ) : (
                <span className="text-slate-400">—</span>
              )}
            </div>

            <div className="text-slate-400">Tools Used</div>
            <div className="text-slate-200">
              {metadata.tools_used && metadata.tools_used.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {metadata.tools_used.map((tool) => (
                    <span
                      key={tool}
                      className="rounded-lg border border-[#8BB8E8]/28 bg-[#8BB8E8]/12 px-1.5 py-0.5 text-[10px] text-[#8BB8E8]"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-slate-400">—</span>
              )}
            </div>

            <div className="text-slate-400">Prompt ID</div>
            <div
              className="truncate font-mono text-[10px] tabular-nums text-slate-200"
              title={metadata.llm_prompt_id}
            >
              {metadata.llm_prompt_id
                ? `${metadata.llm_prompt_id.slice(0, 20)}...`
                : '—'}
            </div>
          </>
        )}
      </div>

      {metadata.escalation_triggered && (
        <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-2">
          <AlertTriangle
            className="h-3.5 w-3.5 shrink-0 text-[#E88D72]"
            aria-hidden="true"
          />
          <span className="font-medium text-[#E88D72]">Escalated</span>
          <span className="font-mono text-[10px] tabular-nums text-slate-400">
            Case: {metadata.case_id}
          </span>
        </div>
      )}
    </motion.div>
  );
}
