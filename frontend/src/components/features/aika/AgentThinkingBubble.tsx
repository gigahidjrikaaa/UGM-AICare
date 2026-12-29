'use client';

import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import {
  Brain,
  Shield,
  ListChecks,
  GitBranch,
  Search,
  Sparkles,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { SANCTUARY_EASING } from '@/lib/designSystem';
import type { ThinkingStep } from '@/types/thinking';

interface AgentThinkingBubbleProps {
  steps: ThinkingStep[];
  activeAgents: string[];
  isActive: boolean;
  elapsedSeconds: number;
  className?: string;
}

const AGENT_CONFIG: Record<
  string,
  { color: string; bgColor: string; borderColor: string; label: string }
> = {
  STA: {
    color: 'text-[#E88D72]',
    bgColor: 'bg-[#E88D72]/13',
    borderColor: 'border-[#E88D72]/32',
    label: 'STA',
  },
  TCA: {
    color: 'text-[#8BB8E8]',
    bgColor: 'bg-[#8BB8E8]/12',
    borderColor: 'border-[#8BB8E8]/28',
    label: 'TCA',
  },
  CMA: {
    color: 'text-[#FFCA40]',
    bgColor: 'bg-[#FFCA40]/12',
    borderColor: 'border-[#FFCA40]/30',
    label: 'CMA',
  },
  IA: {
    color: 'text-[#8BB8E8]',
    bgColor: 'bg-[#8BB8E8]/12',
    borderColor: 'border-[#8BB8E8]/28',
    label: 'IA',
  },
  AIKA: {
    color: 'text-[#6EC4A7]',
    bgColor: 'bg-[#6EC4A7]/12',
    borderColor: 'border-[#6EC4A7]/30',
    label: 'AIKA',
  },
};

const KIND_ICONS = {
  searching: Search,
  analyzing: Brain,
  routing: GitBranch,
  planning: ListChecks,
  assessing: Shield,
  synthesizing: Sparkles,
};

export function AgentThinkingBubble({
  steps,
  activeAgents,
  isActive,
  elapsedSeconds,
  className = '',
}: AgentThinkingBubbleProps) {
  const stepsContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (stepsContainerRef.current) {
      stepsContainerRef.current.scrollTop = stepsContainerRef.current.scrollHeight;
    }
  }, [steps]);

  const displaySteps =
    steps.length > 0
      ? steps
      : [
          {
            id: 'fallback-processing',
            kind: 'analyzing' as const,
            agent: 'AIKA',
            label: 'Memproses pesanmu...',
            timestamp: new Date().toISOString(),
          },
        ];

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.2, ease: SANCTUARY_EASING }}
      className={`flex items-start gap-2.5 ${className}`}
    >
      <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-white/15 bg-[#021029]">
        <Image
          src="/aika-human.webp"
          alt="Aika"
          width={32}
          height={32}
          className="h-full w-full object-cover"
        />
      </div>

      <div className="flex max-w-[85%] flex-col items-start sm:max-w-[75%]">
        <div className="flex min-w-[260px] flex-col overflow-hidden rounded-2xl rounded-bl-md border border-white/10 bg-[#04112E]/95">
          <div className="flex items-center justify-between border-b border-white/10 bg-[#021029]/70 px-3 py-2">
            <div className="flex items-center gap-2">
              {activeAgents.length > 0 ? (
                <div className="flex -space-x-1">
                  {activeAgents.map((agent, i) => {
                    const conf = AGENT_CONFIG[agent.toUpperCase()] || AGENT_CONFIG.AIKA;
                    return (
                      <div
                        key={`${agent}-${i}`}
                        className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border border-[#021029] text-[8px] font-bold ${conf.bgColor} ${conf.color}`}
                        title={conf.label}
                      >
                        {conf.label.charAt(0)}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <span
                  className="h-2 w-2 rounded-full bg-[#6EC4A7]"
                  aria-hidden="true"
                />
              )}
              <span className="text-xs font-medium text-slate-200">
                Aika sedang berpikir
              </span>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-400">
              {elapsedSeconds}s
            </span>
          </div>

          <div
            ref={stepsContainerRef}
            className="flex max-h-[180px] flex-col overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-white/10"
          >
            <AnimatePresence initial={false}>
              {displaySteps.map((step, index) => {
                const isLast = index === displaySteps.length - 1 && isActive;
                const Icon = KIND_ICONS[step.kind] || Brain;
                const conf = AGENT_CONFIG[step.agent] || AGENT_CONFIG.AIKA;

                return (
                  <motion.div
                    key={step.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, ease: SANCTUARY_EASING }}
                    className="flex items-start gap-2.5 rounded-lg px-1.5 py-1.5"
                  >
                    <div className="mt-0.5 shrink-0">
                      {isLast ? (
                        <Loader2
                          className={`h-3.5 w-3.5 animate-spin motion-reduce:animate-none ${conf.color}`}
                          aria-hidden="true"
                        />
                      ) : (
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-[#6EC4A7]"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Icon
                            className={`h-3 w-3 shrink-0 ${isLast ? 'text-slate-200' : 'text-slate-400'}`}
                            aria-hidden="true"
                          />
                          <span
                            className={`text-xs ${isLast ? 'font-medium text-[#EFE6D5]' : 'text-slate-400'}`}
                          >
                            {step.label}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 rounded-lg border px-1.5 py-0.5 text-[9px] font-medium ${conf.bgColor} ${conf.borderColor} ${conf.color}`}
                        >
                          {conf.label}
                        </span>
                      </div>

                      {(step.detail || step.resultSummary) && (
                        <div className="mt-0.5 flex items-center justify-between gap-2 pl-4.5">
                          {step.detail && (
                            <span className="max-w-[180px] truncate text-[10px] italic text-slate-400">
                              &ldquo;{step.detail}&rdquo;
                            </span>
                          )}
                          {step.resultSummary && (
                            <span className="ml-auto whitespace-nowrap text-[9px] font-medium text-slate-300">
                              {step.resultSummary}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        <div className="ml-1 mt-1 text-[10px] text-slate-400">
          {isActive ? 'Sedang menyusun jawaban...' : 'Selesai'}
        </div>
      </div>
    </motion.div>
  );
}
