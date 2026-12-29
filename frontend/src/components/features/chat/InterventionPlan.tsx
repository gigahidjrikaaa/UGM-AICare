// src/components/features/chat/InterventionPlan.tsx
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Heart,
  BookOpen,
  Play,
} from 'lucide-react';
import { InterventionPlan as InterventionPlanType } from '@/types/chat';
import {
  FOCUS_RING,
  SANCTUARY_EASING,
  SANCTUARY_MOTION,
} from '@/lib/designSystem';
import { cn } from '@/lib/utils';

interface InterventionPlanProps {
  plan: InterventionPlanType;
}

export function InterventionPlan({ plan }: InterventionPlanProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());

  const toggleStep = (stepId: string) => {
    setCompletedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(stepId)) next.delete(stepId);
      else next.add(stepId);
      return next;
    });
  };

  const totalSteps = plan.plan_steps.length;
  const completedCount = completedSteps.size;
  const progressRatio = totalSteps > 0 ? completedCount / totalSteps : 0;
  const progressPercent = Math.round(progressRatio * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: SANCTUARY_EASING }}
      className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-[#04112E]/95"
    >
      <div className="bg-[#021029]/75 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-1 items-start gap-3">
            <div className="shrink-0 rounded-xl border border-[#FFCA40]/30 bg-[#FFCA40]/12 p-2.5">
              <Sparkles className="h-5 w-5 text-[#FFCA40]" aria-hidden="true" />
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-semibold text-[#F8FAFC] sm:text-base">
                  Rencana Dukungan untuk Kamu
                </h4>
                <span className="rounded-lg border border-[#FFCA40]/30 bg-[#FFCA40]/12 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#FFCA40]">
                  {completedCount}/{totalSteps} selesai
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Beberapa langkah kecil yang bisa kamu coba satu per satu, sesuai ritmemu.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.06] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? 'Tutup rencana' : 'Buka rencana'}
          >
            {isExpanded ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {totalSteps > 0 && (
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300">Progres Kamu</span>
              <span className="font-mono font-semibold tabular-nums text-[#FFCA40]">
                {progressPercent}%
              </span>
            </div>
            <div
              className="h-1.5 w-full overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progres rencana dukungan"
            >
              <div
                style={{ transform: `scaleX(${progressRatio})` }}
                className="h-full w-full origin-left rounded-full bg-[#6EC4A7] transition-transform duration-350 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
              />
            </div>
          </div>
        )}
      </div>

      <div
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
          isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden border-t border-white/10">
          {plan.plan_steps.length > 0 && (
            <div className="space-y-2.5 p-4 sm:p-5">
              <h5 className="mb-1 flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Heart className="h-3.5 w-3.5 text-[#6EC4A7]" aria-hidden="true" />
                Langkah Aksi
              </h5>
              {plan.plan_steps.map((step, index) => {
                const isCompleted = completedSteps.has(step.id);
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => toggleStep(step.id)}
                    aria-pressed={isCompleted}
                    className={cn(
                      'flex min-h-11 w-full items-start gap-3 rounded-xl border p-3.5 text-left',
                      SANCTUARY_MOTION.surface,
                      SANCTUARY_MOTION.press,
                      FOCUS_RING,
                      isCompleted
                        ? 'border-[#6EC4A7]/30 bg-[#6EC4A7]/10'
                        : 'border-white/10 bg-[#021029]/70 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#071A42]',
                    )}
                  >
                    <div className="mt-0.5 shrink-0">
                      {isCompleted ? (
                        <CheckCircle2
                          className="h-5 w-5 text-[#6EC4A7]"
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/25 font-mono text-[11px] font-semibold tabular-nums text-slate-300">
                          {index + 1}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          'text-sm leading-relaxed',
                          isCompleted
                            ? 'text-slate-400 line-through'
                            : 'font-medium text-[#EFE6D5]',
                        )}
                      >
                        {step.label}
                      </p>
                      {step.duration_min && (
                        <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] tabular-nums text-slate-400">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          <span>{step.duration_min} menit</span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {plan.resource_cards.length > 0 && (
            <div className="space-y-2.5 px-4 pb-4 sm:px-5 sm:pb-5">
              <h5 className="mb-1 flex items-center gap-2 text-xs font-semibold text-slate-300">
                <BookOpen className="h-3.5 w-3.5 text-[#8BB8E8]" aria-hidden="true" />
                Sumber Bantuan Tambahan
              </h5>
              {plan.resource_cards.map((card) => {
                const isActivity = card.resource_type === 'activity' && card.activity_id;

                if (isActivity) {
                  return (
                    <Link
                      key={card.resource_id}
                      href={`/activities?play=${card.activity_id}`}
                      className={`block rounded-xl border border-[#6EC4A7]/30 bg-[#6EC4A7]/10 p-3.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#6EC4A7]/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#6EC4A7]/15 ${SANCTUARY_MOTION.surface} ${FOCUS_RING}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#6EC4A7]/35 bg-[#021029]">
                          <Play className="h-4 w-4 text-[#6EC4A7]" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-[#F8FAFC]">
                              {card.title}
                            </p>
                            <span className="rounded-lg border border-[#6EC4A7]/30 bg-[#6EC4A7]/12 px-2 py-0.5 text-[10px] font-medium text-[#6EC4A7]">
                              Interaktif
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-300">
                            {card.summary}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                }

                return (
                  <a
                    key={card.resource_id}
                    href={card.url || '#'}
                    target={card.url ? '_blank' : undefined}
                    rel={card.url ? 'noopener noreferrer' : undefined}
                    className={cn(
                      'block rounded-xl border border-white/10 bg-[#021029]/70 p-3.5',
                      card.url &&
                        `[@media(hover:hover)_and_(pointer:fine)]:hover:border-[#8BB8E8]/40 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#071A42] ${SANCTUARY_MOTION.surface} ${FOCUS_RING}`,
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#F8FAFC]">
                          {card.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {card.summary}
                        </p>
                      </div>
                      {card.url && (
                        <ExternalLink
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#8BB8E8]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </a>
                );
              })}
            </div>
          )}

          {plan.next_check_in && (
            <div className="px-4 pb-4 sm:px-5 sm:pb-5">
              <div className="rounded-xl border border-[#8BB8E8]/28 bg-[#8BB8E8]/10 p-3.5">
                <p className="text-xs leading-relaxed text-[#CFE2F7]">
                  <span className="font-semibold text-[#F8FAFC]">
                    Check-in berikutnya:
                  </span>{' '}
                  {new Date(plan.next_check_in).toLocaleString('id-ID', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Aku akan tanya kabar kamu lagi di waktu itu.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
