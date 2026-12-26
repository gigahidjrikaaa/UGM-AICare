'use client';

import { motion } from 'framer-motion';
import { ChartBarIcon } from '@heroicons/react/24/outline';
import {
  DIMENSION_LABELS,
  INSTRUMENT_CONFIG,
  RISK_CONFIG,
  type RiskLevel,
  type ScreeningDashboard,
  type ScreeningDimension,
} from '@/types/admin/screening';

const RISK_LEVELS: RiskLevel[] = [
  'critical',
  'severe',
  'moderate',
  'mild',
  'none',
];

export function RiskAnalyticsColumn({
  dashboard,
}: {
  dashboard: ScreeningDashboard | null;
}) {
  if (!dashboard) return null;

  const maxConcernCount =
    dashboard.top_concerns.length > 0
      ? Math.max(...dashboard.top_concerns.map((c) => c.count))
      : 1;

  return (
    <div className="xl:col-span-1 space-y-6 lg:space-y-8">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-md shadow-xl"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <ChartBarIcon className="w-5 h-5 text-[#FFCA40]" />
            Risk Stratification
          </h2>
        </div>

        <div className="space-y-3">
          {RISK_LEVELS.map((level) => {
            const count = dashboard.risk_distribution[level];
            const config = RISK_CONFIG[level];
            const percentage =
              dashboard.total_profiles > 0
                ? ((count / dashboard.total_profiles) * 100).toFixed(1)
                : '0';

            return (
              <div
                key={level}
                className={`p-3 rounded-xl border ${config.borderColor} ${config.bgColor.replace('/10', '/5')} flex items-center justify-between relative overflow-hidden group`}
              >
                <div
                  className="absolute inset-y-0 left-0 w-1 bg-current opacity-50"
                  style={{ color: config.color.replace('text-', '') }}
                />
                <div className="relative z-10 flex items-center gap-3 pl-3">
                  <div
                    className={`w-2.5 h-2.5 rounded-full ${config.bgColor.replace('/10', '/100')} border border-white/20`}
                  />
                  <span className="text-sm font-bold text-white/90 uppercase tracking-wide">
                    {config.label}
                  </span>
                </div>
                <div className="relative z-10 flex flex-col items-end">
                  <div className={`text-xl font-bold shadow-sm ${config.color}`}>
                    {count}
                  </div>
                  <div className="text-[10px] text-white/40">{percentage}%</div>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      {dashboard.top_concerns.length > 0 && (
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-md shadow-xl"
        >
          <h2 className="text-lg font-bold text-white mb-6">
            Prevailing Primary Concerns
          </h2>
          <div className="space-y-3">
            {dashboard.top_concerns.slice(0, 5).map((item, idx) => {
              const key = item.concern as ScreeningDimension;
              const instrument = INSTRUMENT_CONFIG[key];
              const percentage = Math.min(
                (item.count / (maxConcernCount || 1)) * 100,
                100,
              );

              return (
                <div key={`${item.concern}-${item.count}`} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-white/80 font-medium">
                        {DIMENSION_LABELS[key] || item.concern}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-mono border ${instrument?.borderColor || 'border-white/20'} ${instrument?.color || 'text-white/70'}`}
                      >
                        {instrument?.code || 'N/A'}
                      </span>
                    </div>
                    <span className="text-white/50 font-mono">
                      {item.count} profiles
                    </span>
                  </div>
                  <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width,background-color] duration-1000 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                        idx === 0 ? 'bg-[#FFCA40]' : 'bg-white/30'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}
    </div>
  );
}
