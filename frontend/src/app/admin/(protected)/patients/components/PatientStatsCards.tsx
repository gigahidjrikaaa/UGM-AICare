'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  BarChart2,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  XAxis,
} from 'recharts';
import type { TrendsResponse } from '@/types/admin/dashboard';
import type { RiskLevel, ScreeningDashboard } from '@/types/admin/screening';
import type { UserStats } from '@/types/admin/users';

const RISK_LEVELS: RiskLevel[] = [
  'none',
  'mild',
  'moderate',
  'severe',
  'critical',
];

interface PatientStatsCardsProps {
  stats: UserStats | null;
  screeningDashboard: ScreeningDashboard | null;
  trends: TrendsResponse | null;
}

export function PatientStatsCards({
  stats,
  screeningDashboard,
  trends,
}: PatientStatsCardsProps) {
  const riskChartData = useMemo(
    () =>
      RISK_LEVELS.map((level) => ({
        level,
        count: screeningDashboard?.risk_distribution[level] ?? 0,
      })),
    [screeningDashboard],
  );

  const highRiskCount =
    (screeningDashboard?.risk_distribution['critical'] || 0) +
    (screeningDashboard?.risk_distribution['severe'] || 0);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-white/50">
              Total Monitored Users
            </p>
            <h3 className="mt-1 text-3xl font-bold text-white">
              {stats?.total_users || 0}
            </h3>
          </div>
          <div className="rounded-lg bg-blue-500/10 p-3">
            <BarChart2 className="h-6 w-6 text-blue-400" />
          </div>
        </div>
        <div className="mt-4">
          <div className="flex h-10 w-full items-center">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends?.cases_opened_trend ?? []}>
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-[10px] text-white/40">
            Cases opened · last 30 days
          </p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-xl border border-red-500/20 bg-linear-to-br from-red-500/10 to-transparent p-5 backdrop-blur-sm"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-white/50">
              Requires Attention
            </p>
            <h3 className="mt-1 text-3xl font-bold text-red-500">
              {screeningDashboard?.profiles_requiring_attention || 0}
            </h3>
          </div>
          <div className="rounded-lg bg-red-500/20 p-3">
            <AlertTriangle className="h-6 w-6 text-red-400" />
          </div>
        </div>
        <div className="mt-4">
          <div className="flex h-10 w-full items-center">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskChartData}>
                <XAxis dataKey="level" hide />
                <Bar
                  dataKey="count"
                  fill="#ef4444"
                  radius={[2, 2, 0, 0]}
                  opacity={0.8}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-[10px] text-white/40">
            Current risk distribution
          </p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-white/50">
              High Risk Profiles
            </p>
            <h3 className="mt-1 text-3xl font-bold text-orange-400">
              {highRiskCount}
            </h3>
          </div>
          <div className="rounded-lg bg-orange-500/10 p-3">
            <ShieldAlert className="h-6 w-6 text-orange-400" />
          </div>
        </div>
        <div className="mt-4">
          <div className="flex h-10 w-full items-center">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends?.sentiment_trend ?? []}>
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#f97316"
                  fill="#f97316"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-[10px] text-white/40">
            Avg wellness score · last 30 days
          </p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-white/50">
              Engagement Health
            </p>
            <h3 className="mt-1 text-3xl font-bold text-green-400">
              {stats?.active_users_7d || 0}
            </h3>
          </div>
          <div className="rounded-lg bg-green-500/10 p-3">
            <RefreshCw className="h-6 w-6 text-green-400" />
          </div>
        </div>
        <div className="mt-4">
          <div className="flex h-10 w-full items-center">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trends?.cases_closed_trend ?? []}>
                <Bar
                  dataKey="value"
                  fill="#4ade80"
                  radius={[2, 2, 0, 0]}
                  opacity={0.8}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-[10px] text-white/40">
            Cases closed · last 30 days
          </p>
        </div>
      </motion.div>
    </div>
  );
}
