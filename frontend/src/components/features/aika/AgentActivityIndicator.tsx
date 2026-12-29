/**
 * Agent Activity Indicator
 *
 * Shows real-time agent activity with calm mineral accents to indicate
 * which agents are currently working on processing the user's message.
 */

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { SANCTUARY_EASING } from '@/lib/designSystem';

interface AgentActivityIndicatorProps {
  activeAgents: string[];
  className?: string;
}

const AGENT_COLORS = {
  STA: {
    name: 'Safety Triage',
    color: '#E88D72',
    bgColor: 'bg-[#E88D72]/13',
    borderColor: 'border-[#E88D72]/32',
    textColor: 'text-[#E88D72]',
  },
  TCA: {
    name: 'Therapeutic Coach',
    color: '#8BB8E8',
    bgColor: 'bg-[#8BB8E8]/12',
    borderColor: 'border-[#8BB8E8]/28',
    textColor: 'text-[#8BB8E8]',
  },
  CMA: {
    name: 'Case Management',
    color: '#FFCA40',
    bgColor: 'bg-[#FFCA40]/12',
    borderColor: 'border-[#FFCA40]/30',
    textColor: 'text-[#FFCA40]',
  },
  IA: {
    name: 'Insights',
    color: '#8BB8E8',
    bgColor: 'bg-[#8BB8E8]/12',
    borderColor: 'border-[#8BB8E8]/28',
    textColor: 'text-[#8BB8E8]',
  },
  AIKA: {
    name: 'Aika',
    color: '#6EC4A7',
    bgColor: 'bg-[#6EC4A7]/12',
    borderColor: 'border-[#6EC4A7]/30',
    textColor: 'text-[#6EC4A7]',
  },
};

export function AgentActivityIndicator({
  activeAgents,
  className = '',
}: AgentActivityIndicatorProps) {
  const prefersReducedMotion = useReducedMotion();

  if (!activeAgents || activeAgents.length === 0) {
    return null;
  }

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.2, ease: SANCTUARY_EASING }}
      className={`flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#04112E]/90 px-3 py-2.5 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        {activeAgents.map((agent, index) => {
          const agentInfo =
            AGENT_COLORS[agent as keyof typeof AGENT_COLORS] || AGENT_COLORS.AIKA;

          return (
            <motion.div
              key={agent}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.18, delay: index * 0.05, ease: SANCTUARY_EASING }}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 ${agentInfo.bgColor} ${agentInfo.borderColor}`}
            >
              <Loader2
                className={`h-3.5 w-3.5 animate-spin motion-reduce:animate-none ${agentInfo.textColor}`}
                aria-hidden="true"
              />
              <span className={`text-xs font-medium ${agentInfo.textColor}`}>
                {agentInfo.name}
              </span>
            </motion.div>
          );
        })}
      </div>

      <motion.div
        animate={prefersReducedMotion ? undefined : { opacity: [0.55, 1, 0.55] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        className="ml-auto text-xs text-slate-400"
      >
        Memproses...
      </motion.div>
    </motion.div>
  );
}

interface CompactAgentActivityProps {
  activeAgents: string[];
}

export function CompactAgentActivity({ activeAgents }: CompactAgentActivityProps) {
  if (!activeAgents || activeAgents.length === 0) {
    return (
      <div className="flex items-center gap-2">
        <Loader2
          className="h-3.5 w-3.5 animate-spin text-[#6EC4A7] motion-reduce:animate-none"
          aria-hidden="true"
        />
        <span className="text-xs text-slate-300">Aika sedang berpikir...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {activeAgents.map((agent, index) => {
        const agentInfo =
          AGENT_COLORS[agent as keyof typeof AGENT_COLORS] || AGENT_COLORS.AIKA;

        return (
          <motion.div
            key={agent}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.18, delay: index * 0.05, ease: SANCTUARY_EASING }}
            className="flex items-center gap-1.5"
          >
            <Loader2
              className={`h-3.5 w-3.5 animate-spin motion-reduce:animate-none ${agentInfo.textColor}`}
              aria-hidden="true"
            />
            <span className={`text-xs font-medium ${agentInfo.textColor}`}>
              {agentInfo.name}
            </span>
          </motion.div>
        );
      })}
    </div>
  );
}
