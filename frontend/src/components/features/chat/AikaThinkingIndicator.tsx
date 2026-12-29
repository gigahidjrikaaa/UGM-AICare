'use client';

import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Brain, Shield, Heart, Users, Sparkles, CheckCircle2 } from 'lucide-react';
import { SANCTUARY_EASING } from '@/lib/designSystem';

interface AgentStatusUpdate {
  type: 'thinking' | 'status' | 'agent' | 'complete';
  message?: string;
  node?: string;
  agent?: string;
  name?: string;
  description?: string;
}

interface AikaThinkingIndicatorProps {
  status: AgentStatusUpdate | null;
  isActive: boolean;
}

const AGENT_CONFIG: Record<
  string,
  {
    icon: React.ElementType;
    color: string;
    dotColor: string;
    bgColor: string;
    borderColor: string;
  }
> = {
  STA: {
    icon: Shield,
    color: 'text-[#E88D72]',
    dotColor: 'bg-[#E88D72]',
    bgColor: 'bg-[#E88D72]/13',
    borderColor: 'border-[#E88D72]/32',
  },
  TCA: {
    icon: Heart,
    color: 'text-[#8BB8E8]',
    dotColor: 'bg-[#8BB8E8]',
    bgColor: 'bg-[#8BB8E8]/12',
    borderColor: 'border-[#8BB8E8]/28',
  },
  CMA: {
    icon: Users,
    color: 'text-[#FFCA40]',
    dotColor: 'bg-[#FFCA40]',
    bgColor: 'bg-[#FFCA40]/12',
    borderColor: 'border-[#FFCA40]/30',
  },
  IA: {
    icon: Sparkles,
    color: 'text-[#8BB8E8]',
    dotColor: 'bg-[#8BB8E8]',
    bgColor: 'bg-[#8BB8E8]/12',
    borderColor: 'border-[#8BB8E8]/28',
  },
  AIKA: {
    icon: Brain,
    color: 'text-[#6EC4A7]',
    dotColor: 'bg-[#6EC4A7]',
    bgColor: 'bg-[#6EC4A7]/12',
    borderColor: 'border-[#6EC4A7]/30',
  },
};

export function AikaThinkingIndicator({
  status,
  isActive,
}: AikaThinkingIndicatorProps) {
  const prefersReducedMotion = useReducedMotion();

  if (!isActive || !status) {
    return null;
  }

  const agentName = status.agent?.toUpperCase() || 'AIKA';
  const config = AGENT_CONFIG[agentName] || AGENT_CONFIG.AIKA;
  const IconComponent = status.type === 'complete' ? CheckCircle2 : config.icon;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        role="status"
        aria-live="polite"
        key={`${status.type}-${status.node || status.agent || 'default'}`}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.2, ease: SANCTUARY_EASING }}
        className={`inline-flex items-center gap-2.5 rounded-xl border px-3 py-2 ${
          status.type === 'complete'
            ? 'border-[#6EC4A7]/30 bg-[#6EC4A7]/12'
            : `${config.bgColor} ${config.borderColor}`
        }`}
      >
        <div
          className={`shrink-0 ${status.type === 'complete' ? 'text-[#6EC4A7]' : config.color}`}
        >
          <IconComponent className="h-4 w-4" aria-hidden="true" />
        </div>

        <div className="flex-1 text-sm">
          {status.type === 'agent' && status.name ? (
            <div className="flex flex-col">
              <span className="font-medium text-[#F8FAFC]">{status.name}</span>
              {status.description && (
                <span className="text-[11px] text-slate-300">{status.description}</span>
              )}
            </div>
          ) : (
            <span className="text-[#EFE6D5]">{status.message || 'Memproses...'}</span>
          )}
        </div>

        {(status.type === 'thinking' || status.type === 'status') && (
          <div className="flex items-center gap-1" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className={`h-1.5 w-1.5 rounded-full ${config.dotColor}`}
                animate={
                  prefersReducedMotion ? undefined : { opacity: [0.35, 1, 0.35] }
                }
                transition={{
                  duration: 1.4,
                  repeat: Infinity,
                  delay: i * 0.2,
                  ease: 'easeInOut',
                }}
              />
            ))}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

export function AikaThinkingCompact({ message }: { message?: string }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2.5 px-3.5 py-2.5"
    >
      <Brain className="h-4 w-4 shrink-0 text-[#6EC4A7]" aria-hidden="true" />
      <span className="text-xs font-medium text-[#EFE6D5]">
        {message || 'Aika sedang mengetik...'}
      </span>
      <div className="ml-auto flex items-center gap-1" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-[#6EC4A7]"
            animate={prefersReducedMotion ? undefined : { opacity: [0.35, 1, 0.35] }}
            transition={{
              duration: 1.4,
              repeat: Infinity,
              delay: i * 0.2,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>
    </div>
  );
}
