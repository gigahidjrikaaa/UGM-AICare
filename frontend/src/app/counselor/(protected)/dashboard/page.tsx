'use client';

import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import {
  FiActivity,
  FiAlertTriangle,
  FiClipboard,
  FiMessageSquare,
  FiUsers,
} from 'react-icons/fi';
import { apiCall } from '@/utils/adminApi';
import {
  CaseloadSignalsCard,
  PriorityFollowUpCard,
  QuickActionsCard,
} from './components/DashboardSidebarPanels';
import StatCard from './components/StatCard';
import TodayAppointmentsCard from './components/TodayAppointmentsCard';
import type {
  CaseStats,
  ProgressItem,
  ProgressResponse,
  TodayAppointment,
  UnreadAlertStats,
} from './types';

const EMPTY_CASE_STATS: CaseStats = {
  total_cases: 0,
  open_cases: 0,
  in_progress_cases: 0,
  closed_cases: 0,
  critical_cases: 0,
  high_priority_cases: 0,
};

const EMPTY_ALERT_STATS: UnreadAlertStats = {
  total_unread: 0,
};

const DASHBOARD_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException && error.name === 'AbortError';

export default function CounselorDashboard() {
  const { t } = useI18n();
  const [caseStats, setCaseStats] = useState<CaseStats | null>(null);
  const [todayAppointments, setTodayAppointments] = useState<TodayAppointment[]>([]);
  const [progressItems, setProgressItems] = useState<ProgressItem[]>([]);
  const [alertStats, setAlertStats] = useState<UnreadAlertStats | null>(null);
  const [isLoadingCaseStats, setIsLoadingCaseStats] = useState(true);
  const [isLoadingAppointments, setIsLoadingAppointments] = useState(true);
  const [isLoadingProgress, setIsLoadingProgress] = useState(true);
  const [isLoadingAlerts, setIsLoadingAlerts] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const dashboardDateLabel = useMemo(() => DASHBOARD_DATE_FORMATTER.format(new Date()), []);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    const loadDashboardData = async () => {
      const failedSections: string[] = [];

      try {
        setIsLoadingCaseStats(true);
        setIsLoadingAppointments(true);
        setIsLoadingProgress(true);
        setIsLoadingAlerts(true);
        setError(null);

        const tasks = [
          apiCall<CaseStats>('/api/v1/counselor/cases/stats', { signal: controller.signal })
            .then((nextCaseStats) => {
              if (isMounted) setCaseStats(nextCaseStats);
            })
            .catch((loadError) => {
              if (!isAbortError(loadError)) {
                console.error('Failed to load counselor case stats:', loadError);
                failedSections.push('case stats');
              }
            })
            .finally(() => {
              if (isMounted) setIsLoadingCaseStats(false);
            }),
          apiCall<TodayAppointment[]>('/api/v1/counselor/upcoming-today', {
            signal: controller.signal,
          })
            .then((nextAppointments) => {
              if (isMounted) setTodayAppointments(nextAppointments);
            })
            .catch((loadError) => {
              if (!isAbortError(loadError)) {
                console.error('Failed to load upcoming appointments:', loadError);
                failedSections.push('appointments');
              }
            })
            .finally(() => {
              if (isMounted) setIsLoadingAppointments(false);
            }),
          apiCall<ProgressResponse>('/api/v1/counselor/progress', { signal: controller.signal })
            .then((nextProgress) => {
              if (isMounted) setProgressItems(nextProgress.items || []);
            })
            .catch((loadError) => {
              if (!isAbortError(loadError)) {
                console.error('Failed to load progress insights:', loadError);
                failedSections.push('progress');
              }
            })
            .finally(() => {
              if (isMounted) setIsLoadingProgress(false);
            }),
          apiCall<UnreadAlertStats>('/api/v1/counselor/alerts/stats/unread', {
            signal: controller.signal,
          })
            .then((nextAlertStats) => {
              if (isMounted) setAlertStats(nextAlertStats);
            })
            .catch((loadError) => {
              if (!isAbortError(loadError)) {
                console.error('Failed to load unread alert stats:', loadError);
                failedSections.push('alerts');
              }
            })
            .finally(() => {
              if (isMounted) setIsLoadingAlerts(false);
            }),
        ];

        await Promise.allSettled(tasks);

        if (isMounted && failedSections.length > 0) {
          setError(`Some sections failed to load (${failedSections.join(', ')}).`);
        }
      } catch (loadError) {
        if (!isMounted || isAbortError(loadError)) return;
        console.error('Failed to load counselor dashboard data:', loadError);
        setError('Failed to load counselor dashboard data.');
      } finally {
        if (isMounted) {
          setIsLoadingCaseStats(false);
          setIsLoadingAppointments(false);
          setIsLoadingProgress(false);
          setIsLoadingAlerts(false);
        }
      }
    };

    void loadDashboardData();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [reloadKey]);

  const { trendSummary, urgentFocusPatients } = useMemo(() => {
    const summary = {
      improving: 0,
      stable: 0,
      declining: 0,
      activePatients: 0,
    };

    const decliningPatients: ProgressItem[] = [];

    for (const item of progressItems) {
      if (item.trend === 'improving') summary.improving += 1;
      else if (item.trend === 'stable') summary.stable += 1;
      else if (item.trend === 'declining') {
        summary.declining += 1;
        decliningPatients.push(item);
      }

      if (item.active_cases > 0) summary.activePatients += 1;
    }

    decliningPatients.sort((left, right) => right.active_cases - left.active_cases);

    return {
      trendSummary: summary,
      urgentFocusPatients: decliningPatients.slice(0, 3),
    };
  }, [progressItems]);

  const currentCaseStats = caseStats ?? EMPTY_CASE_STATS;
  const currentAlertStats = alertStats ?? EMPTY_ALERT_STATS;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F8FAFC]">
          {t('counselor.dashboard.title')}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {t('counselor.dashboard.subtitle')}
        </p>
      </div>

      {error ? (
        <div role="alert" aria-live="assertive" className="rounded-xl border border-[#FFCA40]/30 bg-[#FFCA40]/12 p-4 text-sm text-[#FFCA40]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((previous) => previous + 1)}
              className="rounded-lg border border-[#FFCA40]/40 bg-[#FFCA40]/15 px-3 py-1.5 text-xs font-semibold text-[#FFCA40] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFCA40]/25 active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
            >
              {t('counselor.dashboard.retry_failed')}
            </button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label={t('counselor.dashboard.stat_intake')}
          value={isLoadingCaseStats ? '--' : currentCaseStats.open_cases}
          subtitle={
            isLoadingCaseStats
              ? 'Loading intake metrics...'
              : `${currentCaseStats.critical_cases} critical in intake`
          }
          icon={<FiAlertTriangle className="h-5 w-5" />}
          tone={currentCaseStats.critical_cases > 0 ? 'red' : 'gold'}
        />
        <StatCard
          label={t('counselor.dashboard.stat_active')}
          value={isLoadingCaseStats ? '--' : currentCaseStats.in_progress_cases}
          subtitle={
            isLoadingCaseStats
              ? 'Loading active caseload...'
              : `${currentCaseStats.total_cases} total assigned`
          }
          icon={<FiClipboard className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label={t('counselor.dashboard.stat_high_risk')}
          value={
            isLoadingCaseStats
              ? '--'
              : currentCaseStats.critical_cases + currentCaseStats.high_priority_cases
          }
          subtitle={isLoadingCaseStats ? 'Loading risk distribution...' : 'Critical + high severity'}
          icon={<FiActivity className="h-5 w-5" />}
          tone="red"
        />
        <StatCard
          label={t('counselor.dashboard.stat_patients')}
          value={isLoadingProgress ? '--' : trendSummary.activePatients}
          subtitle={
            isLoadingProgress
              ? 'Loading trajectory signals...'
              : `${trendSummary.declining} need attention`
          }
          icon={<FiUsers className="h-5 w-5" />}
          tone="green"
        />
        <StatCard
          label={t('counselor.dashboard.stat_alerts')}
          value={isLoadingAlerts ? '--' : currentAlertStats.total_unread}
          subtitle={
            isLoadingAlerts ? 'Loading notification state...' : 'Clinical system notifications'
          }
          icon={<FiMessageSquare className="h-5 w-5" />}
          tone={currentAlertStats.total_unread > 0 ? 'gold' : 'green'}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 space-y-6">
          <TodayAppointmentsCard
            dashboardDateLabel={dashboardDateLabel}
            isLoading={isLoadingAppointments}
            appointments={todayAppointments}
          />
          <PriorityFollowUpCard
            isLoading={isLoadingProgress}
            hasItems={progressItems.length > 0}
            urgentFocusPatients={urgentFocusPatients}
          />
        </div>

        <div className="space-y-6">
          <CaseloadSignalsCard isLoading={isLoadingProgress} trendSummary={trendSummary} />
          <QuickActionsCard />
        </div>
      </div>
    </div>
  );
}
