'use client';

import React from 'react';
import { motion } from 'framer-motion';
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
      <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
        <h3 className="mb-4 flex items-center text-lg font-semibold text-white">
          <Zap className="mr-2 h-5 w-5 text-[#75BFFF]" />
          Slowest Endpoints
        </h3>
        {systemHealth.top_slow_endpoints.length === 0 ? (
          <p className="py-4 text-center text-white/55">No slow endpoints detected</p>
        ) : (
          <div className="space-y-3">
            {systemHealth.top_slow_endpoints.map((endpoint, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#06183D]/70 p-3"
              >
                <div>
                  <p className="font-medium text-white">{endpoint.endpoint}</p>
                  <p className="text-sm text-white/65">{endpoint.requests} requests</p>
                </div>
                <span className="font-semibold text-amber-300">{endpoint.avg_response_time}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
        <h3 className="mb-4 flex items-center text-lg font-semibold text-white">
          <XCircle className="mr-2 h-5 w-5 text-red-400" />
          Highest Error Rates
        </h3>
        {systemHealth.top_error_endpoints.length === 0 ? (
          <p className="py-4 text-center text-white/55">No endpoints with errors</p>
        ) : (
          <div className="space-y-3">
            {systemHealth.top_error_endpoints.map((endpoint, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#06183D]/70 p-3"
              >
                <div>
                  <p className="font-medium text-white">{endpoint.endpoint}</p>
                  <p className="text-sm text-white/65">{endpoint.total_requests} requests</p>
                </div>
                <span className="font-semibold text-red-400">{endpoint.error_rate}</span>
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
        icon={<Users className="h-6 w-6" />}
      />
      <MetricCard
        title="Waiting Connections"
        value={databaseHealth.performance.waiting_connections}
        subtitle="Queued requests"
        icon={<Clock className="h-6 w-6" />}
        status={databaseHealth.performance.waiting_connections > 0 ? 'warning' : 'healthy'}
      />
      <MetricCard
        title="Slow Queries"
        value={databaseHealth.performance.slow_queries}
        subtitle="Last hour"
        icon={<Database className="h-6 w-6" />}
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
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
      <h3 className="mb-4 flex items-center text-lg font-semibold text-white">
        <Code className="mr-2 h-5 w-5 text-emerald-400" />
        Code Quality Report
      </h3>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#75BFFF]/25 bg-[#75BFFF]/10 p-4 text-center">
          <p className="text-2xl font-bold text-[#75BFFF]">
            {cleanupReport.summary.total_files_with_issues}
          </p>
          <p className="text-sm text-white/70">Files with issues</p>
        </div>
        <div className="rounded-xl border border-[#FFCA40]/25 bg-[#FFCA40]/10 p-4 text-center">
          <p className="text-2xl font-bold text-[#FFCA40]">{totalIssues}</p>
          <p className="text-sm text-white/70">Total issues</p>
        </div>
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-center">
          <p className="text-2xl font-bold text-emerald-400">
            {cleanupReport.recommendations.length}
          </p>
          <p className="text-sm text-white/70">Recommendations</p>
        </div>
      </div>

      {cleanupReport.recommendations.length > 0 && (
        <div className="space-y-2">
          {cleanupReport.recommendations.map((recommendation, index) => (
            <div key={index} className="rounded-xl border border-white/10 bg-[#06183D]/70 p-3">
              <p className="text-white/85">{recommendation}</p>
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
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
            <h3 className="mb-4 flex items-center text-lg font-semibold text-white">
              <BarChart3 className="mr-2 h-5 w-5 text-[#C175FF]" />
              Performance Summary
            </h3>

            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-red-400">{systemHealth.alerts.critical}</p>
                <p className="text-sm text-white/70">Critical</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-amber-300">{systemHealth.alerts.warning}</p>
                <p className="text-sm text-white/70">Warning</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-[#75BFFF]">{systemHealth.alerts.info}</p>
                <p className="text-sm text-white/70">Info</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {databaseHealth?.recommendations && databaseHealth.recommendations.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
          <h3 className="mb-4 flex items-center text-lg font-semibold text-white">
            <Settings className="mr-2 h-5 w-5 text-[#FFCA40]" />
            System Recommendations
          </h3>

          <div className="space-y-3">
            {databaseHealth.recommendations.map((recommendation, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-start space-x-3 rounded-xl border border-white/10 bg-[#06183D]/70 p-3"
              >
                <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-[#FFCA40]" />
                <p className="text-white/85">{recommendation}</p>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
