/**
 * Displays an individual intervention plan using Low-Arousal Editorial Sanctuary tokens.
 */

'use client';

import React, { memo, useState } from 'react';
import {
  Archive,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import {
  SanctuaryBadge,
  SanctuaryButton,
} from '@/components/ui/SanctuaryPrimitives';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';
import { useArchivePlan, useCompleteStep } from '@/hooks/useInterventionPlans';
import type { InterventionPlanRecord } from '@/services/interventionPlanApi';

interface PlanCardProps {
  plan: InterventionPlanRecord;
  onUpdate?: () => void;
  compact?: boolean;
}

export const PlanCard: React.FC<PlanCardProps> = memo(function PlanCard({
  plan,
  onUpdate,
  compact = false,
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isArchiveDialogOpen, setIsArchiveDialogOpen] = useState(false);
  const { completeStep, isLoading: isCompletingStep } = useCompleteStep();
  const { archivePlan, isLoading: isArchiving } = useArchivePlan();

  const handleStepToggle = async (stepIndex: number, currentlyCompleted: boolean) => {
    try {
      await completeStep(plan.id, stepIndex, !currentlyCompleted, undefined, () => {
        if (onUpdate) onUpdate();
      });
    } catch (error) {
      console.error('Failed to toggle step:', error);
    }
  };

  const handleConfirmArchive = async () => {
    try {
      await archivePlan(plan.id, () => {
        setIsArchiveDialogOpen(false);
        if (onUpdate) onUpdate();
      });
    } catch (error) {
      console.error('Failed to archive plan:', error);
    }
  };

  const archiveDialog = (
    <AccessibleDialog
      open={isArchiveDialogOpen}
      onClose={() => {
        if (!isArchiving) setIsArchiveDialogOpen(false);
      }}
      title="Arsipkan rencana ini?"
      description="Rencana yang diarsipkan tidak akan tampil di daftar aktifmu."
      size="sm"
      closeLabel="Tutup dialog"
      footer={
        <>
          <SanctuaryButton
            variant="secondary"
            size="sm"
            onClick={() => setIsArchiveDialogOpen(false)}
            disabled={isArchiving}
          >
            Batal
          </SanctuaryButton>
          <SanctuaryButton
            variant="terracotta"
            size="sm"
            onClick={() => void handleConfirmArchive()}
            disabled={isArchiving}
          >
            {isArchiving ? 'Mengarsipkan...' : 'Arsipkan'}
          </SanctuaryButton>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-slate-300">
        Apakah kamu yakin ingin mengarsipkan{' '}
        <span className="font-semibold text-white">
          {plan.plan_title || 'Rencana Intervensi'}
        </span>
        ?
      </p>
    </AccessibleDialog>
  );

  const completedSteps = plan.completion_tracking?.completed_steps?.length || 0;
  const totalSteps = plan.plan_data?.plan_steps?.length || 0;
  const completionPercentage = Math.max(
    0,
    Math.min(100, plan.completion_tracking?.completion_percentage || 0),
  );
  const progressScale = completionPercentage / 100;

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

  if (compact) {
    return (
      <>
        <div
          className={`group rounded-xl border border-white/10 bg-[#021029]/85 p-3 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/20 ${SANCTUARY_MOTION.surface}`}
        >
          <div className="flex items-center gap-2.5">
            <div className="relative h-10 w-10 shrink-0">
              <svg className="h-10 w-10 -rotate-90" viewBox="0 0 40 40" aria-hidden="true">
                <circle
                  cx="20"
                  cy="20"
                  r="16"
                  stroke="currentColor"
                  strokeWidth="3"
                  fill="none"
                  className="text-white/10"
                />
                <circle
                  cx="20"
                  cy="20"
                  r="16"
                  stroke="currentColor"
                  strokeWidth="3"
                  fill="none"
                  strokeDasharray={`${completionPercentage} 100`}
                  strokeLinecap="round"
                  className="text-[#8BB8E8]"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-mono text-[9px] font-semibold tabular-nums text-slate-300">
                {Math.round(completionPercentage)}%
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="mb-0.5 truncate text-xs font-medium leading-tight text-white">
                {plan.plan_title || 'Rencana Intervensi'}
              </h3>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                <span className="tabular-nums">
                  {completedSteps}/{totalSteps} langkah
                </span>
                <span className="h-1 w-1 rounded-full bg-white/20" aria-hidden="true" />
                <span>{formatDate(plan.created_at)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsArchiveDialogOpen(true)}
              disabled={isArchiving}
              className={`min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/15 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F7C6B6] disabled:opacity-50 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
              title="Arsipkan"
              aria-label="Arsipkan rencana"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
        {archiveDialog}
      </>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#04112E]/90 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]">
        <div className="p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="mb-1.5 text-sm font-semibold leading-snug text-white">
                  {plan.plan_title || 'Rencana Intervensi'}
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1 text-xs text-slate-400">
                    <Calendar className="h-3 w-3" aria-hidden="true" />
                    {formatDate(plan.created_at)}
                  </span>
                  <SanctuaryBadge tone="mist">{plan.status}</SanctuaryBadge>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsArchiveDialogOpen(true)}
              disabled={isArchiving}
              className={`min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg p-2 text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/15 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F7C6B6] disabled:opacity-50 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
              title="Arsipkan rencana"
              aria-label="Arsipkan rencana"
            >
              <Archive className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium tabular-nums text-slate-400">
                {completedSteps}/{totalSteps} langkah
              </span>
              <span className="font-mono font-semibold tabular-nums text-[#8BB8E8]">
                {Math.round(completionPercentage)}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={Math.round(completionPercentage)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progres langkah rencana"
              className="h-1.5 w-full overflow-hidden rounded-full bg-white/10"
            >
              <div
                className="h-full w-full origin-left rounded-full bg-[#8BB8E8] transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
                style={{ transform: `scaleX(${progressScale})` }}
              />
            </div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            aria-expanded={isExpanded}
            className={`min-h-11 flex w-full items-center justify-between px-5 py-2.5 text-left [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.03] ${SANCTUARY_MOTION.control} ${FOCUS_RING}`}
          >
            <span className="text-xs font-medium text-slate-300">
              {isExpanded ? 'Sembunyikan' : 'Tampilkan'} langkah
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
                isExpanded ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {isExpanded ? (
            <div className="space-y-3 px-5 pb-5">
              <div className="space-y-2">
                {plan.plan_data?.plan_steps?.map((step, index) => {
                  const isCompleted =
                    plan.completion_tracking?.completed_steps?.includes(index) || false;

                  return (
                    <div
                      key={`${plan.id}-step-${index}`}
                      className={`flex items-start gap-3 rounded-xl p-3 ${SANCTUARY_MOTION.surface} ${
                        isCompleted
                          ? 'bg-[#6EC4A7]/10'
                          : 'bg-[#021029]/70'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void handleStepToggle(index, isCompleted)}
                        disabled={isCompletingStep}
                        aria-label={
                          isCompleted
                            ? `Tandai langkah ${index + 1} belum selesai`
                            : `Tandai langkah ${index + 1} selesai`
                        }
                        className={`mt-0.5 shrink-0 rounded-full disabled:opacity-50 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="h-5 w-5 text-[#6EC4A7]" aria-hidden="true" />
                        ) : (
                          <Circle
                            className="h-5 w-5 text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                      <p
                        className={`text-sm leading-relaxed ${
                          isCompleted
                            ? 'text-slate-400 line-through'
                            : 'text-[#EFE6D5]/90'
                        }`}
                      >
                        {step.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              {plan.plan_data?.next_check_in ? (
                <div className="rounded-xl bg-[#021029]/70 p-3.5">
                  <h4 className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#8BB8E8]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Check-in berikutnya
                  </h4>
                  <p className="text-sm text-white">
                    {plan.plan_data.next_check_in.timeframe}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {plan.plan_data.next_check_in.method}
                  </p>
                </div>
              ) : null}

              {plan.plan_data?.resource_cards &&
              plan.plan_data.resource_cards.length > 0 ? (
                <div className="pt-1">
                  <h4 className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-400">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Sumber direkomendasikan
                  </h4>
                  <div className="space-y-2">
                    {plan.plan_data.resource_cards.map((resource, idx) => (
                      <div
                        key={`${plan.id}-res-${idx}`}
                        className="rounded-xl bg-[#021029]/70 p-3"
                      >
                        <p className="text-xs font-semibold text-white">
                          {resource.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">
                          {resource.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      {archiveDialog}
    </>
  );
});
