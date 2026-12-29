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
        <div role="status" aria-live="polite" className="text-center">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-2 border-white/15 border-t-[#FFCA40] mb-4 motion-reduce:animate-none" />
          <p className="text-sm text-slate-400">{t('counselor.escalations.loading')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div role="alert" className="text-center max-w-md rounded-2xl border border-[#E88D72]/32 bg-[#04112E]/90 p-8">
          <div className="text-[#E88D72] mb-4">
            <FiAlertTriangle className="w-10 h-10 mx-auto" />
          </div>
          <p className="text-[#F7C6B6] font-semibold mb-1.5">{t('counselor.escalations.error_title')}</p>
          <p className="text-slate-400 text-sm mb-5">{error}</p>
          <button
            type="button"
            onClick={() => void loadEscalations()}
            className="min-h-10 px-4 py-2 bg-[#E88D72]/15 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/25 border border-[#E88D72]/35 rounded-xl text-sm font-medium text-[#F7C6B6] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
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
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F8FAFC] mb-1.5 flex items-center gap-3">
            <FiBell className="w-7 h-7 text-[#FFCA40]" />
            {t('counselor.escalations.title')}
          </h1>
          <p className="text-sm text-slate-400">
            {t('counselor.escalations.subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadEscalations()}
          className="min-h-10 px-4 py-2 bg-[#071A42]/80 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] border border-white/12 rounded-xl text-sm font-medium text-slate-200 transition-[color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
        >
          <FiRefreshCw className="w-4 h-4" />
          {t('counselor.escalations.refresh')}
        </button>
      </div>

      {criticalCount > 0 && (
        <div role="alert" className="bg-[#E88D72]/13 border border-[#E88D72]/35 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <FiAlertTriangle className="w-5 h-5 shrink-0 text-[#E88D72]" />
            <div>
              <p className="text-[#F7C6B6] font-semibold text-sm">
                {criticalCount} critical {criticalCount === 1 ? 'case' : 'cases'} requiring immediate
                attention
              </p>
              <p className="text-[#F7C6B6]/80 text-xs mt-0.5">
                Please review and take action as soon as possible
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#04112E]/90 border border-white/10 rounded-2xl p-5">
          <div className="text-2xl font-semibold tabular-nums text-[#F8FAFC]">{escalations.length}</div>
          <div className="text-xs text-slate-400 mt-1">Total In Intake Queue</div>
        </div>
        <div className="bg-[#04112E]/90 border border-white/10 rounded-2xl p-5">
          <div className="text-2xl font-semibold tabular-nums text-[#F8FAFC]">{newCount}</div>
          <div className="text-xs text-slate-400 mt-1">New</div>
        </div>
        <div className="bg-[#04112E]/90 border border-[#E88D72]/32 rounded-2xl p-5">
          <div className="text-2xl font-semibold tabular-nums text-[#E88D72]">{criticalCount}</div>
          <div className="text-xs text-slate-400 mt-1">Critical Priority</div>
        </div>
      </div>

      <div className="flex gap-2 border-b border-white/10">
        <button
          type="button"
          onClick={() => setFilter('new')}
          className={`min-h-11 px-4 py-2 font-medium text-sm border-b-2 transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] ${
            filter === 'new'
              ? 'text-[#FFCA40] border-[#FFCA40]'
              : 'text-slate-400 border-transparent [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC]'
          }`}
        >
          {t('counselor.escalations.tab_new')} ({newCount})
        </button>
        <button
          type="button"
          onClick={() => setFilter('waiting')}
          className={`min-h-11 px-4 py-2 font-medium text-sm border-b-2 transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] ${
            filter === 'waiting'
              ? 'text-[#FFCA40] border-[#FFCA40]'
              : 'text-slate-400 border-transparent [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC]'
          }`}
        >
          {t('counselor.escalations.tab_waiting')} ({waitingCount})
        </button>
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`min-h-11 px-4 py-2 font-medium text-sm border-b-2 transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] ${
            filter === 'all'
              ? 'text-[#FFCA40] border-[#FFCA40]'
              : 'text-slate-400 border-transparent [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC]'
          }`}
        >
          {t('counselor.escalations.tab_all')} ({escalations.length})
        </button>
      </div>

      <div className="space-y-4">
        {filteredEscalations.length === 0 ? (
          <div className="bg-[#04112E]/90 border border-white/10 rounded-2xl p-12 text-center">
            <FiCheckCircle className="w-10 h-10 text-[#6EC4A7]/50 mx-auto mb-3" />
            <p className="text-sm text-slate-300">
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
