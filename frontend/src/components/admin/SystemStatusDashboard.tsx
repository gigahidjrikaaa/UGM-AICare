/**
 * System Status Dashboard - Admin panel component for monitoring system health
 */
'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Clock, Database, RefreshCw, TrendingUp } from 'lucide-react';
import { MetricCard, StatusIndicator } from './system-status/StatusWidgets';
import {
  AlertsAndSummarySection,
  ApiPerformanceSection,
  CodeQualitySection,
  DatabasePerformanceSection,
} from './system-status/SystemSections';
import type { CleanupReport, DatabaseHealth, SystemHealth } from './system-status/types';

const SystemStatusDashboard: React.FC = () => {
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);
  const [databaseHealth, setDatabaseHealth] = useState<DatabaseHealth | null>(null);
  const [cleanupReport, setCleanupReport] = useState<CleanupReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [refreshing, setRefreshing] = useState(false);

  const fetchSystemHealth = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/system/api/performance');
      if (response.ok) {
        setSystemHealth(await response.json());
      }
    } catch (error) {
      console.error('Failed to fetch system health:', error);
    }
  }, []);

  const fetchDatabaseHealth = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/system/database/health');
      if (response.ok) {
        setDatabaseHealth(await response.json());
      }
    } catch (error) {
      console.error('Failed to fetch database health:', error);
    }
  }, []);

  const fetchCleanupReport = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/system/cleanup/scan');
      if (response.ok) {
        setCleanupReport(await response.json());
      }
    } catch (error) {
      console.error('Failed to fetch cleanup report:', error);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchSystemHealth(), fetchDatabaseHealth(), fetchCleanupReport()]);
    setLastRefresh(new Date());
    setRefreshing(false);
  }, [fetchCleanupReport, fetchDatabaseHealth, fetchSystemHealth]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await refreshAll();
      setLoading(false);
    };

    loadData();
    const interval = setInterval(refreshAll, 30000);
    return () => clearInterval(interval);
  }, [refreshAll]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <RefreshCw className="mx-auto mb-4 h-8 w-8 animate-spin text-blue-500" />
          <p className="text-white/70">Loading system status...</p>
        </div>
      </div>
    );
  }

  const overallStatus =
    systemHealth?.status === 'critical' || databaseHealth?.status === 'critical'
      ? 'critical'
      : systemHealth?.status === 'warning' || databaseHealth?.status === 'warning'
        ? 'warning'
        : 'healthy';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <StatusIndicator status={overallStatus} className="h-8 w-8" />
            <div>
              <h1 className="text-2xl font-bold text-white">System Status Dashboard</h1>
              <p className="text-white/70">Last updated: {lastRefresh.toLocaleTimeString()}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={refreshAll}
            disabled={refreshing}
            className="flex items-center space-x-2 rounded-lg bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="space-y-6 p-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="API Status"
            value={systemHealth?.status.toUpperCase() || 'UNKNOWN'}
            subtitle={`${systemHealth?.summary.total_endpoints || 0} endpoints`}
            icon={<Activity className="h-6 w-6" />}
            status={systemHealth?.status}
          />
          <MetricCard
            title="Database Status"
            value={databaseHealth?.status.toUpperCase() || 'UNKNOWN'}
            subtitle={`${databaseHealth?.pool_stats.utilization || '0%'} pool usage`}
            icon={<Database className="h-6 w-6" />}
            status={databaseHealth?.status}
          />
          <MetricCard
            title="Response Time"
            value={systemHealth?.summary.average_response_time || '0ms'}
            subtitle="Average last hour"
            icon={<Clock className="h-6 w-6" />}
          />
          <MetricCard
            title="Success Rate"
            value={systemHealth?.summary.overall_success_rate || '0%'}
            subtitle={`${systemHealth?.summary.total_requests_last_hour || 0} requests`}
            icon={<TrendingUp className="h-6 w-6" />}
          />
        </div>

        {systemHealth && <ApiPerformanceSection systemHealth={systemHealth} />}
        {databaseHealth && <DatabasePerformanceSection databaseHealth={databaseHealth} />}
        {cleanupReport && <CodeQualitySection cleanupReport={cleanupReport} />}
        <AlertsAndSummarySection databaseHealth={databaseHealth} systemHealth={systemHealth} />
      </div>
    </div>
  );
};

export default SystemStatusDashboard;
