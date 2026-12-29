/**
 * Aika Loading Message Bubble
 *
 * Displays a calm loading state with Sanctuary mineral accents
 * showing which agents are currently processing the request.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import Image from 'next/image';
import { Brain, Shield, Heart, Users, Sparkles } from 'lucide-react';
import { SANCTUARY_EASING } from '@/lib/designSystem';

interface AikaLoadingBubbleProps {
  activeAgents?: string[];
  currentThinking?: string | null;
  className?: string;
}

const AGENT_CONFIG = {
  STA: {
    name: 'Safety Triage',
    icon: Shield,
    color: 'text-[#E88D72]',
    dotColor: 'bg-[#E88D72]',
    bgColor: 'bg-[#E88D72]/13',
    borderColor: 'border-[#E88D72]/32',
    action: 'Memeriksa keamanan...',
  },
  TCA: {
    name: 'Therapeutic Coach',
    icon: Heart,
    color: 'text-[#8BB8E8]',
    dotColor: 'bg-[#8BB8E8]',
    bgColor: 'bg-[#8BB8E8]/12',
    borderColor: 'border-[#8BB8E8]/28',
    action: 'Menyiapkan dukungan...',
  },
  CMA: {
    name: 'Case Management',
    icon: Users,
    color: 'text-[#FFCA40]',
    dotColor: 'bg-[#FFCA40]',
    bgColor: 'bg-[#FFCA40]/12',
    borderColor: 'border-[#FFCA40]/30',
    action: 'Memeriksa riwayat...',
  },
  IA: {
    name: 'Insights Agent',
    icon: Sparkles,
    color: 'text-[#8BB8E8]',
    dotColor: 'bg-[#8BB8E8]',
    bgColor: 'bg-[#8BB8E8]/12',
    borderColor: 'border-[#8BB8E8]/28',
    action: 'Menganalisis pola...',
  },
  AIKA: {
    name: 'Aika',
    icon: Brain,
    color: 'text-[#6EC4A7]',
    dotColor: 'bg-[#6EC4A7]',
    bgColor: 'bg-[#6EC4A7]/12',
    borderColor: 'border-[#6EC4A7]/30',
    action: 'Memproses...',
  },
};

const DEFAULT_ACTIVITIES = [
  'Sedang berpikir...',
  'Membaca pesanmu...',
  'Menyiapkan ruang yang tenang...',
  'Menyusun jawaban...',
];

export function AikaLoadingBubble({
  activeAgents = [],
  currentThinking = null,
  className = '',
}: AikaLoadingBubbleProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activityIndex, setActivityIndex] = useState(0);

  const currentAgentCode =
    activeAgents.length > 0
      ? (activeAgents[activeAgents.length - 1] as keyof typeof AGENT_CONFIG)
      : null;
  const currentAgent = currentAgentCode ? AGENT_CONFIG[currentAgentCode] : null;

  useEffect(() => {
    if (currentThinking && currentThinking.trim().length > 0) return;
    if (currentAgent) return;

    const interval = setInterval(() => {
      setActivityIndex((prev) => (prev + 1) % DEFAULT_ACTIVITIES.length);
    }, 2800);

    return () => clearInterval(interval);
  }, [currentAgent, currentThinking]);

  const currentActivity =
    currentThinking && currentThinking.trim().length > 0
      ? currentThinking.trim()
      : currentAgent
        ? currentAgent.action
        : DEFAULT_ACTIVITIES[activityIndex];

  const AgentIcon = currentAgent?.icon || Brain;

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

      <div className="flex flex-col items-start">
        <div className="flex min-w-48 items-center gap-3 rounded-2xl rounded-bl-md border border-white/10 bg-[#04112E]/95 px-3.5 py-2.5">
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${currentAgent?.bgColor || 'bg-[#6EC4A7]/12'} ${currentAgent?.borderColor || 'border-[#6EC4A7]/30'}`}
          >
            <AgentIcon
              className={`h-3.5 w-3.5 ${currentAgent?.color || 'text-[#6EC4A7]'}`}
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0 flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentActivity}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.18, ease: SANCTUARY_EASING }}
                className="text-sm text-[#EFE6D5]"
              >
                {currentActivity}
              </motion.div>
            </AnimatePresence>

            {currentAgent && (
              <span className="text-[10px] text-slate-400">{currentAgent.name}</span>
            )}
          </div>

          <div className="flex items-center gap-1" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className={`h-1.5 w-1.5 rounded-full ${currentAgent?.dotColor || 'bg-[#6EC4A7]'}`}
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
        </div>

        <div className="ml-1 mt-1 text-[10px] text-slate-400">
          Sedang mengetik...
        </div>
      </div>
    </motion.div>
  );
}
