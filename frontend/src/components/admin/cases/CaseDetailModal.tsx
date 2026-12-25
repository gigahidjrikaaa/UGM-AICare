/**
 * CaseDetailModal Component
 * Shows full case details with notes, assignments, triage, and conversation preview
 */

'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminButton, AdminErrorBanner, PageSpinner } from '@/components/ui/admin/kit';
import { getCaseConversation, getCaseDetail } from '@/services/adminCaseApi';
import type { CaseDetailResponse, ConversationMessageSummary } from '@/types/admin/cases';
import InterventionPlanModal from './InterventionPlanModal';
import { CaseDetailTabs, type CaseDetailTab } from './detail/CaseDetailTabs';
import { CaseOverviewCard } from './detail/CaseOverviewCard';
import { useCaseTCAPlan } from './detail/useCaseTCAPlan';

export interface CaseDetailModalProps {
  caseId: string;
  isOpen: boolean;
  onClose: () => void;
  onStatusUpdate?: (caseId: string) => void;
  onAssign?: (caseId: string) => void;
}

export default function CaseDetailModal({
  caseId,
  isOpen,
  onClose,
  onStatusUpdate,
  onAssign,
}: CaseDetailModalProps) {
  const [caseDetail, setCaseDetail] = useState<CaseDetailResponse | null>(null);
  const [fullConversation, setFullConversation] = useState<ConversationMessageSummary[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFullConversation, setShowFullConversation] = useState(false);
  const [activeTab, setActiveTab] = useState<CaseDetailTab>('overview');

  const {
    interventionPlanResult,
    showInterventionPlan,
    setShowInterventionPlan,
    generatePlan,
  } = useCaseTCAPlan(caseDetail);

  useEffect(() => {
    if (!isOpen || !caseId) return;

    const fetchDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getCaseDetail(caseId);
        setCaseDetail(data);
      } catch (err) {
        console.error('Failed to fetch case details:', err);
        setError(err instanceof Error ? err.message : 'Failed to load case details');
      } finally {
        setLoading(false);
      }
    };

    void fetchDetails();
  }, [caseId, isOpen]);

  const loadFullConversation = useCallback(async () => {
    if (!caseDetail?.conversation_id) return;

    try {
      const data = await getCaseConversation(caseId, 200);
      setFullConversation(data.messages);
      setShowFullConversation(true);
    } catch (err) {
      console.error('Failed to fetch full conversation:', err);
    }
  }, [caseDetail?.conversation_id, caseId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#001A4D] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 className="text-2xl font-bold text-white">Case Details</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-white/60 transition hover:bg-white/10 hover:text-white"
            aria-label="Close case details"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <PageSpinner />
          ) : error ? (
            <AdminErrorBanner message={error} />
          ) : caseDetail ? (
            <div className="space-y-6">
              <CaseOverviewCard caseDetail={caseDetail} />

              <div className="flex flex-wrap gap-2">
                <AdminButton variant="primary" onClick={() => onStatusUpdate?.(caseId)}>
                  Update Status
                </AdminButton>
                <AdminButton variant="secondary" onClick={() => onAssign?.(caseId)}>
                  Assign / Reassign
                </AdminButton>
                <AdminButton variant="accent" onClick={generatePlan}>
                  Generate Intervention Plan (TCA)
                </AdminButton>
              </div>

              <CaseDetailTabs
                caseDetail={caseDetail}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                showFullConversation={showFullConversation}
                fullConversation={fullConversation}
                onLoadFullConversation={loadFullConversation}
              />
            </div>
          ) : null}
        </div>

        <div className="flex justify-end border-t border-white/10 px-6 py-4">
          <AdminButton variant="secondary" onClick={onClose}>
            Close
          </AdminButton>
        </div>
      </div>

      <InterventionPlanModal
        isOpen={showInterventionPlan}
        onClose={() => setShowInterventionPlan(false)}
        plan={
          interventionPlanResult
            ? {
                intervention_type: interventionPlanResult.intervention_type,
                steps: interventionPlanResult.intervention_plan.plan_steps.map((step, idx) => ({
                  step: step.title,
                  description: step.description,
                  order: idx + 1,
                })),
                resources: interventionPlanResult.intervention_plan.resource_cards.map(
                  (card) => card.title,
                ),
                estimated_duration: interventionPlanResult.intervention_plan.next_check_in?.timeframe,
                follow_up_recommended: true,
              }
            : null
        }
        planId={interventionPlanResult?.intervention_plan_id?.toString()}
        executionTime={interventionPlanResult?.execution_time_ms}
      />
    </div>
  );
}
