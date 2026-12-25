'use client';

import { useCallback, useState } from 'react';
import type { TCAGraphResponse } from '@/services/langGraphApi';
import type { CaseDetailResponse } from '@/types/admin/cases';

export function useCaseTCAPlan(caseDetail: CaseDetailResponse | null) {
  const [interventionPlanResult, setInterventionPlanResult] = useState<TCAGraphResponse | null>(null);
  const [showInterventionPlan, setShowInterventionPlan] = useState(false);

  const generatePlan = useCallback(async () => {
    if (!caseDetail) return;

    try {
      const { langGraphApi } = await import('@/services/langGraphApi');
      const toast = (await import('react-hot-toast')).default;

      const tcaRequest = {
        user_id: Number.parseInt(caseDetail.user_hash.substring(0, 8), 16) % 10000,
        session_id: caseDetail.session_id || caseDetail.conversation_id || `case_${caseDetail.id}`,
        user_hash: caseDetail.user_hash,
        severity:
          caseDetail.severity === 'med'
            ? 'moderate'
            : (caseDetail.severity as 'critical' | 'high' | 'moderate' | 'low'),
        message: caseDetail.summary_redacted || 'Generate intervention plan for this case',
        intent: 'intervention_plan_generation',
        risk_level:
          caseDetail.severity === 'critical'
            ? 3
            : caseDetail.severity === 'high'
              ? 2
              : caseDetail.severity === 'med'
                ? 1
                : 0,
      };

      toast.loading('Generating intervention plan with TCA...', { id: 'tca-gen' });
      const result = await langGraphApi.executeTCA(tcaRequest);

      if (result.success && result.intervention_plan) {
        toast.success('✅ Intervention Plan Generated!', { id: 'tca-gen', duration: 2000 });
        setInterventionPlanResult(result);
        setShowInterventionPlan(true);
      } else {
        toast.error(result.errors?.join(', ') || 'Failed to generate intervention plan', {
          id: 'tca-gen',
        });
      }
    } catch (err) {
      const toast = (await import('react-hot-toast')).default;
      toast.error(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`, {
        id: 'tca-gen',
      });
    }
  }, [caseDetail]);

  return {
    interventionPlanResult,
    showInterventionPlan,
    setShowInterventionPlan,
    generatePlan,
  };
}
