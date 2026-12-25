'use client';

import { motion } from 'framer-motion';
import {
  ClockIcon,
  ExclamationTriangleIcon,
  ShieldExclamationIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
import { KPICard } from '@/components/admin/dashboard/KPICard';
import type { ScreeningDashboard } from '@/types/admin/screening';

export function ScreeningOverviewBanners({
  dashboard,
}: {
  dashboard: ScreeningDashboard | null;
}) {
  const clinicalThresholdCount = dashboard
    ? dashboard.risk_distribution.moderate +
      dashboard.risk_distribution.severe +
      dashboard.risk_distribution.critical
    : 0;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-5"
      >
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6 backdrop-blur-md relative overflow-hidden group">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl transition-transform group-hover:scale-150 duration-700" />
          <h2 className="text-[11px] font-bold uppercase tracking-widest text-emerald-400 mb-2 relative z-10 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Extraction Scope
          </h2>
          <p className="text-sm text-white/70 leading-relaxed relative z-10 font-medium">
            Student conversations are analyzed longitudinally across 9 clinical dimensions including depression, anxiety, stress, sleep, and crisis indicators.
          </p>
        </div>

        <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-6 backdrop-blur-md relative overflow-hidden group">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-violet-500/10 rounded-full blur-3xl transition-transform group-hover:scale-150 duration-700" />
          <h2 className="text-[11px] font-bold uppercase tracking-widest text-violet-400 mb-2 relative z-10 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400" /> Processing Engine
          </h2>
          <p className="text-sm text-white/70 leading-relaxed relative z-10 font-medium">
            Signals are evaluated passively by the STA during conversation wind-down. Insights are strictly aligned to standardized thresholds.
          </p>
        </div>

        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-6 backdrop-blur-md relative overflow-hidden group">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-rose-500/10 rounded-full blur-3xl transition-transform group-hover:scale-150 duration-700" />
          <h2 className="text-[11px] font-bold uppercase tracking-widest text-rose-400 mb-2 relative z-10 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400" /> Alert Triggers
          </h2>
          <p className="text-sm text-white/70 leading-relaxed relative z-10 font-medium">
            Risk scores represent compound net limits (Current minus Protective factors). Flags trigger dynamically on Moderate+ severity or sudden downward trajectories.
          </p>
        </div>
      </motion.div>

      {dashboard && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <KPICard
            title="Total Profiles"
            value={dashboard.total_profiles}
            subtitle="Distinct students assessed"
            icon={<UserGroupIcon className="w-6 h-6 text-blue-400" />}
            severity="info"
          />

          <KPICard
            title="Clinical Threshold"
            value={clinicalThresholdCount}
            subtitle="Moderate or higher risk"
            icon={<ExclamationTriangleIcon className="w-6 h-6 text-orange-400" />}
            severity={clinicalThresholdCount > 0 ? 'warning' : 'success'}
          />

          <KPICard
            title="Crisis Alerts"
            value={dashboard.risk_distribution.critical}
            subtitle="C-SSRS positive indicators"
            icon={<ShieldExclamationIcon className="w-6 h-6 text-rose-400" />}
            severity={
              dashboard.risk_distribution.critical > 0 ? 'critical' : 'success'
            }
          />

          <KPICard
            title="Pending Actions"
            value={dashboard.profiles_requiring_attention}
            subtitle="Awaiting counselor review"
            icon={<ClockIcon className="w-6 h-6 text-amber-400" />}
            severity={
              dashboard.profiles_requiring_attention > 0 ? 'warning' : 'info'
            }
          />
        </div>
      )}
    </>
  );
}
