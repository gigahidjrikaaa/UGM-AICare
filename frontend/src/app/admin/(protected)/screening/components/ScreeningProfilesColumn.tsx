'use client';

import { motion } from 'framer-motion';
import { CheckCircleIcon, UserGroupIcon } from '@heroicons/react/24/outline';
import {
  RISK_CONFIG,
  type RiskLevel,
  type ScreeningProfile,
} from '@/types/admin/screening';
import { EmptyState } from '@/components/ui/admin/kit';
import { ScreeningProfileCard } from './ScreeningProfileCard';

interface ScreeningProfilesColumnProps {
  profiles: ScreeningProfile[];
  riskFilter: RiskLevel | 'all';
  attentionFilter: boolean | undefined;
  markingReviewed: number | null;
  onRiskFilterChange: (level: RiskLevel | 'all') => void;
  onToggleAttentionFilter: () => void;
  onSelectProfile: (profile: ScreeningProfile) => void;
  onMarkReviewed: (userId: number) => void;
}

const RISK_LEVELS: RiskLevel[] = [
  'critical',
  'severe',
  'moderate',
  'mild',
  'none',
];

export function ScreeningProfilesColumn({
  profiles,
  riskFilter,
  attentionFilter,
  markingReviewed,
  onRiskFilterChange,
  onToggleAttentionFilter,
  onSelectProfile,
  onMarkReviewed,
}: ScreeningProfilesColumnProps) {
  return (
    <div className="xl:col-span-2">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl flex flex-col shadow-xl h-full"
      >
        <div className="p-6 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-5 bg-white/5 rounded-t-2xl">
          <div>
            <h2 className="text-xl font-bold text-white mb-1">
              Student Profiles
            </h2>
            <div className="text-xs text-white/50 flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#FFCA40] animate-pulse" />
              Viewing {profiles.length} profiles, sorted by priority
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-[#001030]/60 rounded-xl p-1 border border-white/10 flex items-center overflow-x-auto max-w-full custom-scrollbar">
              <button
                type="button"
                onClick={() => onRiskFilterChange('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap ${
                  riskFilter === 'all'
                    ? 'bg-white/20 text-white shadow-md'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                All Types
              </button>
              {RISK_LEVELS.map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => onRiskFilterChange(level)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap ${
                    riskFilter === level
                      ? `${RISK_CONFIG[level].bgColor} ${RISK_CONFIG[level].color} shadow-md`
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {RISK_CONFIG[level].label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleAttentionFilter}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-[color,background-color,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] border ${
                attentionFilter === true
                  ? 'bg-orange-500/10 text-orange-400 border-orange-500/30 shadow-[0_0_10px_rgba(249,115,22,0.15)]'
                  : 'bg-[#001030]/60 text-white/60 border-white/10 hover:border-white/20 hover:text-white'
              }`}
            >
              {attentionFilter === true ? (
                <CheckCircleIcon className="w-4 h-4" />
              ) : (
                <div className="w-3.5 h-3.5 rounded-full border-2 border-white/40" />
              )}
              Needs Review
            </button>
          </div>
        </div>

        <div className="p-6 flex-1">
          {profiles.length === 0 ? (
            <EmptyState
              icon={<UserGroupIcon className="w-12 h-12" />}
              title="No Profiles Found"
              hint="No screening profiles match your current filters. Try changing the risk level or review criteria."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {profiles.map((profile) => (
                <ScreeningProfileCard
                  key={profile.user_id}
                  profile={profile}
                  markingReviewed={markingReviewed}
                  onSelect={onSelectProfile}
                  onMarkReviewed={onMarkReviewed}
                />
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
