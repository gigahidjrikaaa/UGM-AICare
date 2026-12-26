'use client';

import { memo, useMemo } from 'react';
import { CheckCircleIcon, EyeIcon } from '@heroicons/react/24/outline';
import {
  DIMENSION_LABELS,
  INSTRUMENT_CONFIG,
  type ScreeningDimension,
  type ScreeningProfile,
} from '@/types/admin/screening';
import { RiskBadge, getTrendLabel } from '../utils';

interface ScreeningProfileCardProps {
  profile: ScreeningProfile;
  markingReviewed: number | null;
  onSelect: (profile: ScreeningProfile) => void;
  onMarkReviewed: (userId: number) => void;
}

export const ScreeningProfileCard = memo(function ScreeningProfileCard({
  profile,
  markingReviewed,
  onSelect,
  onMarkReviewed,
}: ScreeningProfileCardProps) {
  const trend = getTrendLabel(profile.risk_trajectory);
  const topDimensions = useMemo(
    () =>
      [...profile.dimension_scores]
        .sort((a, b) => b.net_score - a.net_score)
        .slice(0, 3),
    [profile.dimension_scores],
  );

  return (
    <div className="rounded-xl border border-white/10 bg-[#001D58]/30 p-5 hover:border-white/25 hover:bg-[#001D58]/60 transition-[background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group flex flex-col shadow-lg">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 shrink-0 rounded-xl bg-linear-to-br from-white/10 to-white/5 flex items-center justify-center text-sm font-bold text-white/90 shadow-inner border border-white/10">
            {profile.user_email?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white truncate">
              {profile.user_name || 'Anonymous User'}
            </h3>
            <p className="text-[11px] text-white/50 truncate font-mono mt-0.5">
              {profile.user_email}
            </p>
          </div>
        </div>
        <div className="shrink-0">
          <RiskBadge level={profile.overall_risk} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-0 mb-5 bg-black/20 rounded-lg border border-white/5 overflow-hidden">
        <div className="text-center p-2.5">
          <p className="text-[9px] text-white/40 uppercase tracking-widest mb-1 font-semibold">
            Sessions
          </p>
          <p className="text-xs font-bold text-white font-mono">
            {profile.total_sessions_analyzed}
          </p>
        </div>
        <div className="text-center p-2.5 border-l border-r border-white/5">
          <p className="text-[9px] text-white/40 uppercase tracking-widest mb-1 font-semibold">
            Trend
          </p>
          <p
            className={`text-xs font-bold flex items-center justify-center gap-1 ${trend.color}`}
          >
            <span>{trend.icon}</span>
            {trend.label}
          </p>
        </div>
        <div className="text-center p-2.5">
          <p className="text-[9px] text-white/40 uppercase tracking-widest mb-1 font-semibold">
            Updated
          </p>
          <p className="text-xs font-bold text-white/80">
            {new Date(profile.updated_at).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
            })}
          </p>
        </div>
      </div>

      {topDimensions.length > 0 && (
        <div className="space-y-2.5 mb-6">
          {topDimensions.map((dim) => {
            const instrument =
              INSTRUMENT_CONFIG[dim.dimension as ScreeningDimension];
            const barWidth = Math.min(dim.net_score * 100, 100);
            return (
              <div
                key={`${profile.user_id}-${dim.dimension}`}
                className="group/dim"
              >
                <div className="flex items-center justify-between text-[11px] mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-1.5 py-0.5 rounded-[4px] font-mono leading-none font-bold ${instrument?.bgColor || 'bg-white/10'} ${instrument?.color || 'text-white/70'}`}
                    >
                      {instrument?.code || dim.dimension}
                    </span>
                    <span className="text-white/60 font-medium truncate max-w-[100px]">
                      {DIMENSION_LABELS[dim.dimension as ScreeningDimension] ||
                        dim.dimension}
                    </span>
                  </div>
                  <span className="text-white/50 font-mono">
                    {(dim.net_score * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-black/40 overflow-hidden border border-white/5">
                  <div
                    className={`h-full rounded-full transition-[width,background-color] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                      barWidth > 60
                        ? 'bg-rose-400'
                        : barWidth > 30
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-white/10 mt-auto">
        <button
          type="button"
          onClick={() => onSelect(profile)}
          className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-semibold text-white transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] w-full justify-center shadow-sm"
        >
          <EyeIcon className="w-4 h-4" />
          Clinical Details
        </button>
        {profile.requires_attention && (
          <button
            type="button"
            onClick={() => onMarkReviewed(profile.user_id)}
            disabled={markingReviewed === profile.user_id}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs font-semibold transition-[background-color,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-50 w-full justify-center shadow-sm"
          >
            <CheckCircleIcon
              className={`w-4 h-4 ${
                markingReviewed === profile.user_id ? 'animate-pulse' : ''
              }`}
            />
            {markingReviewed === profile.user_id ? 'Reviewing...' : 'Mark Reviewed'}
          </button>
        )}
      </div>
    </div>
  );
});
