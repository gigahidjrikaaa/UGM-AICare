'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpenIcon,
  CheckCircleIcon,
  ShieldExclamationIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import {
  DIMENSION_LABELS,
  INSTRUMENT_CONFIG,
  RISK_CONFIG,
  getSeverityLabel,
  type ScreeningDimension,
  type ScreeningProfile,
} from '@/types/admin/screening';
import { RiskBadge, getTrendLabel } from '../utils';

function DimensionBar({
  dimension,
  score,
}: {
  dimension: string;
  score: number;
}) {
  const dim = dimension as ScreeningDimension;
  const instrument = INSTRUMENT_CONFIG[dim];
  const severity = getSeverityLabel(dim, score);
  const severityConfig = RISK_CONFIG[severity];
  const width = Math.min(score * 100, 100);

  return (
    <div className="space-y-3 bg-black/10 rounded-xl p-4 border border-white/5">
      <div className="flex justify-between items-start gap-4">
        <div className="flex items-center gap-3">
          <span
            className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold tracking-wider ${instrument?.bgColor || 'bg-white/10'} ${instrument?.color || 'text-white/70'}`}
          >
            {instrument?.code || dim}
          </span>
          <div>
            <div className="text-sm font-medium text-white/90">
              {DIMENSION_LABELS[dim] || dimension}
            </div>
            {instrument && (
              <div className="text-[10px] text-white/40 mt-0.5">
                {instrument.name}
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-md bg-white/5 ${severityConfig.color}`}
          >
            {severityConfig.label}
          </span>
          <span className="text-[10px] font-mono text-white/40">
            {(score * 100).toFixed(0)}% Score
          </span>
        </div>
      </div>
      <div className="h-2.5 bg-[#001030] rounded-full overflow-hidden border border-white/5 relative">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${width}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className={`h-full ${severityConfig.bgColor.replace('/10', '/60')} relative`}
        >
          <div className="absolute inset-0 bg-linear-to-r from-transparent to-white/20" />
        </motion.div>
      </div>
    </div>
  );
}

interface ScreeningDetailModalProps {
  profile: ScreeningProfile | null;
  markingReviewed: number | null;
  onClose: () => void;
  onMarkReviewed: (userId: number) => void;
}

export function ScreeningDetailModal({
  profile,
  markingReviewed,
  onClose,
  onMarkReviewed,
}: ScreeningDetailModalProps) {
  return (
    <AnimatePresence>
      {profile && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 lg:p-8">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-[#00081c]/80 backdrop-blur-md"
            onClick={onClose}
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', bounce: 0.3, duration: 0.4 }}
            className="relative bg-[#001D58] rounded-2xl border border-white/10 shadow-2xl shadow-black max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="flex items-start justify-between px-6 py-6 border-b border-white/10 bg-white/5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl -mr-16 -mt-16" />
              <div className="flex items-center gap-5 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-white/15 to-white/5 flex items-center justify-center text-2xl font-bold text-white shadow-inner border border-white/20">
                  {profile.user_email?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white leading-tight mb-1">
                    {profile.user_name || 'Anonymous User'}
                  </h2>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-white/60">
                    <span className="font-mono">{profile.user_email}</span>
                    <span className="text-white/20">•</span>
                    <span className="font-mono text-xs bg-black/20 px-2 py-0.5 rounded border border-white/5">
                      ID: {profile.user_id}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-3 relative z-10">
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 text-white/40 hover:text-white hover:bg-white/10 rounded-lg transition-colors absolute -top-2 -right-2"
                >
                  <XMarkIcon className="w-6 h-6" />
                </button>
                <div className="mt-4">
                  <RiskBadge level={profile.overall_risk} />
                </div>
              </div>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-8 bg-linear-to-b from-transparent to-black/20">
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-white/5 border border-white/5 flex flex-col items-center justify-center">
                  <div className="text-2xl font-bold text-white mb-1 font-mono">
                    {profile.total_sessions_analyzed}
                  </div>
                  <div className="text-xs text-white/50 uppercase tracking-widest font-semibold">
                    Total Sessions
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-white/5 border border-white/5 flex flex-col items-center justify-center">
                  <div
                    className={`text-2xl font-bold mb-1 flex items-center gap-2 ${
                      getTrendLabel(profile.risk_trajectory).color
                    }`}
                  >
                    {getTrendLabel(profile.risk_trajectory).icon}
                  </div>
                  <div className="text-xs text-white/50 uppercase tracking-widest font-semibold">
                    {getTrendLabel(profile.risk_trajectory).label} Trend
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-white/5 border border-white/5 flex flex-col items-center justify-center text-center">
                  <div className="text-sm font-bold text-white/90 mb-1">
                    {new Date(profile.updated_at).toLocaleDateString(
                      undefined,
                      { year: 'numeric', month: 'short', day: 'numeric' },
                    )}
                  </div>
                  <div className="text-xs text-white/50 uppercase tracking-widest font-semibold">
                    Last Updated
                  </div>
                </div>
              </div>

              {profile.protective_factors &&
                profile.protective_factors.length > 0 && (
                  <div>
                    <h3 className="text-xs text-emerald-400 uppercase tracking-widest font-bold mb-3 flex items-center gap-2">
                      <ShieldExclamationIcon className="w-4 h-4" />
                      Protective Features
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {profile.protective_factors.map((factor, i) => (
                        <span
                          key={i}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-sm"
                        >
                          {DIMENSION_LABELS[factor as ScreeningDimension] ||
                            factor}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

              <div>
                <h3 className="text-xs text-[#FFCA40] uppercase tracking-widest font-bold mb-4 flex items-center gap-2">
                  <BookOpenIcon className="w-4 h-4" />
                  Detailed Instrument Analysis
                </h3>
                <div className="space-y-3">
                  {[...profile.dimension_scores]
                    .sort((a, b) => b.net_score - a.net_score)
                    .map((d) => (
                      <DimensionBar
                        key={d.dimension}
                        dimension={d.dimension}
                        score={d.net_score}
                      />
                    ))}
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-white/10 bg-white/5 flex items-center justify-end gap-3 rounded-b-2xl">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-transparent hover:bg-white/5 text-white/70 hover:text-white font-medium rounded-xl transition-colors"
              >
                Close Window
              </button>
              {profile.requires_attention && (
                <button
                  type="button"
                  onClick={() => onMarkReviewed(profile.user_id)}
                  disabled={markingReviewed === profile.user_id}
                  className="flex items-center gap-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold rounded-xl transition-[background-color,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-50 shadow-lg shadow-emerald-500/20"
                >
                  <CheckCircleIcon className="w-5 h-5" />
                  Mark as Clinically Reviewed
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
