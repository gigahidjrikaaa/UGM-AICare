'use client';

import { motion } from 'framer-motion';
import { AlertTriangle, BarChart2, RefreshCw, ShieldAlert } from 'lucide-react';
import type { ScreeningDashboard } from '@/types/admin/screening';
import type { UserStats } from '@/types/admin/users';

interface UsersStatsGridProps {
  stats: UserStats | null;
  screeningDashboard: ScreeningDashboard | null;
}

export function UsersStatsGrid({ stats, screeningDashboard }: UsersStatsGridProps) {
  const criticalCount = screeningDashboard?.risk_distribution['critical'] || 0;
  const severeCount = screeningDashboard?.risk_distribution['severe'] || 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-5"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-white/50">Total Monitored Users</p>
            <h3 className="text-3xl font-bold text-white mt-1">
              {stats?.total_users || 0}
            </h3>
          </div>
          <div className="p-3 bg-blue-500/10 rounded-lg">
            <BarChart2 className="w-6 h-6 text-blue-400" />
          </div>
        </div>
        <div className="mt-4 flex items-center text-sm">
          <span className="text-green-400 font-medium">+{stats?.new_7d || 0}</span>
          <span className="text-white/50 ml-2">new users this week</span>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-linear-to-br from-red-500/10 to-transparent backdrop-blur-sm border border-red-500/20 rounded-xl p-5"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-white/50">Requires Attention</p>
            <h3 className="text-3xl font-bold text-red-500 mt-1">
              {screeningDashboard?.profiles_requiring_attention || 0}
            </h3>
          </div>
          <div className="p-3 bg-red-500/20 rounded-lg">
            <AlertTriangle className="w-6 h-6 text-red-400" />
          </div>
        </div>
        <div className="mt-4 flex items-center text-sm">
          <span className="text-white/70">Across screening signals</span>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-5"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-white/50">High Risk Profiles</p>
            <h3 className="text-3xl font-bold text-orange-400 mt-1">
              {criticalCount + severeCount}
            </h3>
          </div>
          <div className="p-3 bg-orange-500/10 rounded-lg">
            <ShieldAlert className="w-6 h-6 text-orange-400" />
          </div>
        </div>
        <div className="mt-4 flex items-center text-sm">
          <span className="text-orange-400">{criticalCount} Critical</span>
          <span className="text-white/50 mx-2">•</span>
          <span className="text-yellow-400">{severeCount} Severe</span>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-5"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-white/50">Engagement Health</p>
            <h3 className="text-3xl font-bold text-green-400 mt-1">
              {stats?.active_users_7d || 0}
            </h3>
          </div>
          <div className="p-3 bg-green-500/10 rounded-lg">
            <RefreshCw className="w-6 h-6 text-green-400" />
          </div>
        </div>
        <div className="mt-4 flex items-center text-sm text-white/50">
          Active users within the last 7 days
        </div>
      </motion.div>
    </div>
  );
}
