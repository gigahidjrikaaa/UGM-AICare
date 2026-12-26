'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { useRouter } from 'next/navigation';
import {
  FiAlertTriangle,
  FiBell,
  FiCheckCircle,
  FiRefreshCw,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import apiClient from '@/services/api';
import EscalationCard from './components/EscalationCard';
import type { Escalation } from './types';
import { severityPriority, statusPriority } from './utils';

export default function CounselorEscalationsPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [escalations, setEscalations] = useState<Escalation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'new' | 'waiting'>('all');
  const [acceptingId, setAcceptingId] = useState<string | null>(null);

  const loadEscalations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.get<{ cases: Escalation[] }>('/counselor/cases');
      const allCases = response.data.cases || [];
      const escalationCases = allCases.filter((c) => c.status === 'new' || c.status === 'waiting');
      setEscalations(escalationCases);
    } catch (err) {
      console.error('Failed to load escalations:', err);
      setError('Failed to load escalations');
      toast.error('Failed to load escalations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEscalations();
  }, [loadEscalations]);

  const handleAccept = useCallback(
    async (escalationId: string) => {
      try {
        setAcceptingId(escalationId);
        await apiClient.put(`/counselor/cases/${escalationId}/status`, {
          status: 'in_progress',
          note: 'Case accepted by counselor',
        });
        toast.success('Case accepted successfully');
        setEscalations((prev) => prev.filter((e) => e.id !== escalationId));

        const params = new URLSearchParams({
          highlight: escalationId,
          status: 'in_progress',
          source: 'escalations',
        });
        router.push(`/counselor/cases?${params.toString()}`);
      } catch (err) {
        console.error('Failed to accept case:', err);
        toast.error('Failed to accept case');
      } finally {
        setAcceptingId(null);
      }
    },
    [router],
  );

  const handleViewCase = useCallback(
    (escalation: Escalation) => {
      const params = new URLSearchParams({
        highlight: escalation.id,
        status: escalation.status,
        source: 'escalations',
      });
      router.push(`/counselor/cases?${params.toString()}`);
    },
    [router],
  );

  const sortedEscalations = useMemo(
    () =>
      [...escalations].sort((left, right) => {
        const byStatus = statusPriority[left.status] - statusPriority[right.status];
        if (byStatus !== 0) return byStatus;

        const bySeverity = severityPriority[left.severity] - severityPriority[right.severity];
        if (bySeverity !== 0) return bySeverity;

        const leftSla = left.sla_breach_at
          ? new Date(left.sla_breach_at).getTime()
          : Number.POSITIVE_INFINITY;
        const rightSla = right.sla_breach_at
          ? new Date(right.sla_breach_at).getTime()
          : Number.POSITIVE_INFINITY;
        if (leftSla !== rightSla) return leftSla - rightSla;

        return new Date(left.created_at).getTime() - new Date(right.created_at).getTime();
      }),
    [escalations],
  );

  const filteredEscalations = useMemo(
    () =>
      sortedEscalations.filter((e) => {
        if (filter === 'all') return true;
        return e.status === filter;
      }),
    [filter, sortedEscalations],
  );

  const newCount = useMemo(
    () => escalations.filter((e) => e.status === 'new').length,
    [escalations],
  );
  const waitingCount = useMemo(
    () => escalations.filter((e) => e.status === 'waiting').length,
    [escalations],
  );
  const criticalCount = useMemo(
    () => escalations.filter((e) => e.severity === 'critical').length,
    [escalations],
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFCA40] mb-4"></div>
          <p className="text-white/70">{t('counselor.escalations.loading')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="text-red-400 mb-4">
            <FiAlertTriangle className="w-12 h-12 mx-auto" />
          </div>
          <p className="text-red-300 font-semibold mb-2">{t('counselor.escalations.error_title')}</p>
          <p className="text-red-300/70 text-sm mb-4">{error}</p>
          <button
            onClick={() => void loadEscalations()}
            className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 rounded-lg text-sm text-red-300 transition-colors"
          >
            {t('counselor.escalations.retry')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <FiBell className="w-8 h-8 text-[#FFCA40]" />
            {t('counselor.escalations.title')}
          </h1>
          <p className="text-white/60">
            {t('counselor.escalations.subtitle')}
          </p>
        </div>
        <button
          onClick={() => void loadEscalations()}
          className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg text-sm text-white transition-colors flex items-center gap-2"
        >
          <FiRefreshCw className="w-4 h-4" />
          {t('counselor.escalations.refresh')}
        </button>
      </div>

      {criticalCount > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <FiAlertTriangle className="w-6 h-6 text-red-400" />
            <div>
              <p className="text-red-300 font-semibold">
                {criticalCount} critical {criticalCount === 1 ? 'case' : 'cases'} requiring immediate
                attention
              </p>
              <p className="text-red-300/70 text-sm">
                Please review and take action as soon as possible
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">{escalations.length}</div>
          <div className="text-xs text-white/60 mt-1">Total In Intake Queue</div>
        </div>
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">{newCount}</div>
          <div className="text-xs text-white/60 mt-1">New</div>
        </div>
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4">
          <div className="text-2xl font-bold text-red-400">{criticalCount}</div>
          <div className="text-xs text-white/60 mt-1">Critical Priority</div>
        </div>
      </div>

      <div className="flex gap-2 border-b border-white/10">
        <button
          onClick={() => setFilter('new')}
          className={`px-4 py-2 font-medium text-sm transition-colors ${
            filter === 'new'
              ? 'text-[#FFCA40] border-b-2 border-[#FFCA40]'
              : 'text-white/60 hover:text-white/80'
          }`}
        >
          {t('counselor.escalations.tab_new')} ({newCount})
        </button>
        <button
          onClick={() => setFilter('waiting')}
          className={`px-4 py-2 font-medium text-sm transition-colors ${
            filter === 'waiting'
              ? 'text-[#FFCA40] border-b-2 border-[#FFCA40]'
              : 'text-white/60 hover:text-white/80'
          }`}
        >
          {t('counselor.escalations.tab_waiting')} ({waitingCount})
        </button>
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 font-medium text-sm transition-colors ${
            filter === 'all'
              ? 'text-[#FFCA40] border-b-2 border-[#FFCA40]'
              : 'text-white/60 hover:text-white/80'
          }`}
        >
          {t('counselor.escalations.tab_all')} ({escalations.length})
        </button>
      </div>

      <div className="space-y-4">
        {filteredEscalations.length === 0 ? (
          <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-12 text-center">
            <FiCheckCircle className="w-12 h-12 text-white/20 mx-auto mb-3" />
            <p className="text-white/60">
              {escalations.length === 0
                ? t('counselor.escalations.empty_all')
                : t('counselor.escalations.empty_filtered')}
            </p>
          </div>
        ) : (
          filteredEscalations.map((escalation) => (
            <EscalationCard
              key={escalation.id}
              escalation={escalation}
              isAccepting={acceptingId === escalation.id}
              onAccept={(id) => void handleAccept(id)}
              onViewCase={handleViewCase}
            />
          ))
        )}
      </div>
    </div>
  );
}
