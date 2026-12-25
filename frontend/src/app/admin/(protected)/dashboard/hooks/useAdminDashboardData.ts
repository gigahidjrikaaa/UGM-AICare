'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { GenerateReportParams } from '@/components/admin/dashboard/GenerateReportModal';
import { useSSEEventHandler } from '@/contexts/AdminSSEContext';
import {
  generateInsightsReport,
  getActiveUsers,
  getDashboardOverview,
  getDashboardTrends,
} from '@/services/adminDashboardApi';
import type {
  ActiveUsersSummary,
  DashboardOverview,
  TimeRange,
  TrendsResponse,
} from '@/types/admin/dashboard';
import type { AlertData, IAReportGeneratedData } from '@/types/sse';

export type DashboardToast = {
  message: string;
  type: 'success' | 'error' | 'info';
} | null;

export function useAdminDashboardData(timeRange: TimeRange) {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [trends, setTrends] = useState<TrendsResponse | null>(null);
  const [activeUsers, setActiveUsers] = useState<ActiveUsersSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [toast, setToast] = useState<DashboardToast>(null);

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      setError(null);

      try {
        const [overviewRes, trendsRes, activeUsersRes] = await Promise.allSettled([
          getDashboardOverview(timeRange),
          getDashboardTrends(timeRange),
          getActiveUsers(),
        ]);

        if (overviewRes.status === 'fulfilled') {
          setOverview(overviewRes.value);
        } else {
          throw new Error(
            overviewRes.reason?.message ?? 'Failed to load dashboard overview',
          );
        }

        if (trendsRes.status === 'fulfilled') {
          setTrends(trendsRes.value);
        }

        if (activeUsersRes.status === 'fulfilled') {
          setActiveUsers(activeUsersRes.value);
        }

        setLastRefreshed(new Date());
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to load dashboard';
        setError(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [timeRange],
  );

  const loadRef = useRef<((silent?: boolean) => Promise<void>) | undefined>(
    undefined,
  );
  useEffect(() => {
    loadRef.current = loadDashboard;
  }, [loadDashboard]);

  useSSEEventHandler(
    'alert_created',
    useCallback((data: AlertData) => {
      if (data.severity === 'critical' || data.severity === 'high') {
        setToast({
          message: `${data.title}: ${data.message}`,
          type: data.severity === 'critical' ? 'error' : 'info',
        });
      }
      void loadRef.current?.(true);
    }, []),
  );

  useSSEEventHandler(
    'case_updated',
    useCallback(() => {
      void loadRef.current?.(true);
    }, []),
  );

  useSSEEventHandler(
    'sla_breach',
    useCallback((data: AlertData) => {
      setToast({
        message: `SLA BREACH: ${data.message}`,
        type: 'error',
      });
      void loadRef.current?.(true);
    }, []),
  );

  useSSEEventHandler(
    'ia_report_generated',
    useCallback((data: IAReportGeneratedData) => {
      setToast({
        message: `New IA Report: ${data.message}`,
        type: 'success',
      });
      void loadRef.current?.(true);
    }, []),
  );

  const handleGenerateReport = useCallback(async (params: GenerateReportParams) => {
    try {
      await generateInsightsReport(params);
      setToast({
        message:
          'IA Report generated successfully! Dashboard will refresh in a moment.',
        type: 'success',
      });
      setTimeout(() => {
        void loadRef.current?.(true);
      }, 1500);
    } catch (err) {
      setToast({
        message: 'Failed to generate report. Please try again.',
        type: 'error',
      });
      throw err;
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return {
    overview,
    trends,
    activeUsers,
    loading,
    error,
    refreshing,
    lastRefreshed,
    toast,
    setToast,
    loadDashboard,
    handleGenerateReport,
    triggerSilentRefresh: useCallback(() => {
      void loadRef.current?.(true);
    }, []),
  };
}
