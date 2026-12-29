'use client';

import React from 'react';
import {
  BarChart3,
  CheckCircle,
  Clock,
  Code,
  Database,
  Settings,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';
import { AlertsList, MetricCard } from './StatusWidgets';
import type { CleanupReport, DatabaseHealth, SystemHealth } from './types';

export function ApiPerformanceSection({ systemHealth }: { systemHealth: SystemHealth }) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6">
        <h3 className="mb-4 flex items-center text-base font-semibold text-[#F8FAFC]">
          <Zap className="mr-2 h-4 w-4 text-[#8BB8E8]" aria-hidden="true" />
          Slowest Endpoints
        </h3>
        {systemHealth.top_slow_endpoints.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-400">No slow endpoints detected</p>
        ) : (
          <div className="space-y-2.5">
            {systemHealth.top_slow_endpoints.map((endpoint, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-xl bg-[#021029]/70 p-3.5"
              >
                <div>
                  <p className="text-sm font-medium text-[#F8FAFC]">{endpoint.endpoint}</p>
                  <p className="text-xs tabular-nums text-slate-400">{endpoint.requests} requests</p>
                </div>
                <span className="text-sm font-semibold tabular-nums text-[#FFCA40]">
                  {endpoint.avg_response_time}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6">
        <h3 className="mb-4 flex items-center text-base font-semibold text-[#F8FAFC]">
          <XCircle className="mr-2 h-4 w-4 text-[#E88D72]" aria-hidden="true" />
          Highest Error Rates
        </h3>
        {systemHealth.top_error_endpoints.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-400">No endpoints with errors</p>
        ) : (
          <div className="space-y-2.5">
            {systemHealth.top_error_endpoints.map((endpoint, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-xl bg-[#021029]/70 p-3.5"
              >
                <div>
                  <p className="text-sm font-medium text-[#F8FAFC]">{endpoint.endpoint}</p>
                  <p className="text-xs tabular-nums text-slate-400">
                    {endpoint.total_requests} requests
                  </p>
                </div>
                <span className="text-sm font-semibold tabular-nums text-[#E88D72]">
                  {endpoint.error_rate}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function DatabasePerformanceSection({ databaseHealth }: { databaseHealth: DatabaseHealth }) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <MetricCard
        title="Active Connections"
        value={databaseHealth.performance.active_connections}
        subtitle="Currently processing"
        icon={<Users className="h-5 w-5" />}
      />
      <MetricCard
        title="Waiting Connections"
        value={databaseHealth.performance.waiting_connections}
        subtitle="Queued requests"
        icon={<Clock className="h-5 w-5" />}
        status={databaseHealth.performance.waiting_connections > 0 ? 'warning' : 'healthy'}
      />
      <MetricCard
        title="Slow Queries"
        value={databaseHealth.performance.slow_queries}
        subtitle="Last hour"
        icon={<Database className="h-5 w-5" />}
        status={databaseHealth.performance.slow_queries > 0 ? 'warning' : 'healthy'}
      />
    </div>
  );
}

export function CodeQualitySection({ cleanupReport }: { cleanupReport: CleanupReport }) {
  const totalIssues = Object.values(cleanupReport.summary.category_totals).reduce(
    (a, b) => a + b,
    0,
  );

  return (
    <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6">
      <h3 className="mb-4 flex items-center text-base font-semibold text-[#F8FAFC]">
        <Code className="mr-2 h-4 w-4 text-[#6EC4A7]" aria-hidden="true" />
        Code Quality Report
      </h3>

      <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#8BB8E8]/28 bg-[#8BB8E8]/12 p-4 text-center">
          <p className="text-2xl font-semibold tabular-nums text-[#8BB8E8]">
            {cleanupReport.summary.total_files_with_issues}
          </p>
          <p className="text-xs text-slate-300 mt-0.5">Files with issues</p>
        </div>
        <div className="rounded-xl border border-[#FFCA40]/30 bg-[#FFCA40]/12 p-4 text-center">
          <p className="text-2xl font-semibold tabular-nums text-[#FFCA40]">{totalIssues}</p>
          <p className="text-xs text-slate-300 mt-0.5">Total issues</p>
        </div>
        <div className="rounded-xl border border-[#6EC4A7]/30 bg-[#6EC4A7]/12 p-4 text-center">
          <p className="text-2xl font-semibold tabular-nums text-[#6EC4A7]">
            {cleanupReport.recommendations.length}
          </p>
          <p className="text-xs text-slate-300 mt-0.5">Recommendations</p>
        </div>
      </div>

      {cleanupReport.recommendations.length > 0 && (
        <div className="space-y-2">
          {cleanupReport.recommendations.map((recommendation, index) => (
            <div key={index} className="rounded-xl bg-[#021029]/70 p-3.5">
              <p className="text-sm text-slate-200">{recommendation}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AlertsAndSummarySection({
  databaseHealth,
  systemHealth,
}: {
  databaseHealth: DatabaseHealth | null;
  systemHealth: SystemHealth | null;
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {databaseHealth?.alerts && (
          <AlertsList alerts={databaseHealth.alerts} title="Database Alerts" />
        )}

        {systemHealth && (
          <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6">
            <h3 className="mb-4 flex items-center text-base font-semibold text-[#F8FAFC]">
              <BarChart3 className="mr-2 h-4 w-4 text-[#8BB8E8]" aria-hidden="true" />
              Performance Summary
            </h3>

            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-xl bg-[#021029]/70 p-4 text-center">
                <p className="text-2xl font-semibold tabular-nums text-[#E88D72]">
                  {systemHealth.alerts.critical}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">Critical</p>
              </div>
              <div className="rounded-xl bg-[#021029]/70 p-4 text-center">
                <p className="text-2xl font-semibold tabular-nums text-[#FFCA40]">
                  {systemHealth.alerts.warning}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">Warning</p>
              </div>
              <div className="rounded-xl bg-[#021029]/70 p-4 text-center">
                <p className="text-2xl font-semibold tabular-nums text-[#8BB8E8]">
                  {systemHealth.alerts.info}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">Info</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {databaseHealth?.recommendations && databaseHealth.recommendations.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6">
          <h3 className="mb-4 flex items-center text-base font-semibold text-[#F8FAFC]">
            <Settings className="mr-2 h-4 w-4 text-[#FFCA40]" aria-hidden="true" />
            System Recommendations
          </h3>

          <div className="space-y-2.5">
            {databaseHealth.recommendations.map((recommendation, index) => (
              <div
                key={index}
                className="flex items-start gap-3 rounded-xl bg-[#021029]/70 p-3.5"
              >
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#6EC4A7]" aria-hidden="true" />
                <p className="text-sm text-slate-200">{recommendation}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
