'use client';

import UserAvatar from '@/components/ui/profile/UserAvatar';
import { formatFee } from '../utils';
import type { CaseStats, CounselorProfile } from '../types';

interface ProfileSummaryCardProps {
  profile: CounselorProfile;
  stats: CaseStats | null;
  isEditing: boolean;
  previewImageUrl: string;
  isTogglingAvailability: boolean;
  onToggleAvailability: () => void;
}

export default function ProfileSummaryCard({
  profile,
  stats,
  isEditing,
  previewImageUrl,
  isTogglingAvailability,
  onToggleAvailability,
}: ProfileSummaryCardProps) {
  return (
    <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-6">
      <div className="text-center mb-6">
        <div className="relative h-24 w-24 rounded-full overflow-hidden border-2 border-[#FFCA40]/30 bg-[#FFCA40]/10 mx-auto mb-4">
          <UserAvatar
            src={isEditing ? previewImageUrl : profile.image_url}
            name={profile.name}
            initialsClassName="text-3xl"
          />
        </div>
        <h2 className="text-xl font-bold text-white mb-1">{profile.name}</h2>
        {profile.specialization ? (
          <p className="text-sm text-white/60">{profile.specialization}</p>
        ) : null}

        <div className="mt-4 flex items-center justify-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${profile.is_available ? 'bg-green-400' : 'bg-gray-400'}`}
          ></div>
          <span className="text-xs text-white/70">
            {profile.is_available ? 'Available' : 'Unavailable'}
          </span>
          <button
            onClick={onToggleAvailability}
            disabled={isTogglingAvailability}
            className="ml-2 px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/20 rounded-lg text-[11px] text-white/70 hover:text-white transition-[color,background-color,border-color,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-50"
          >
            {profile.is_available ? 'Set unavailable' : 'Set available'}
          </button>
        </div>
      </div>

      <div className="space-y-3 pt-6 border-t border-white/10">
        <div className="flex items-center justify-between">
          <span className="text-sm text-white/60">Total Cases</span>
          <span className="text-sm font-semibold text-white">{stats?.total_cases ?? '—'}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-white/60">Open / In Progress</span>
          <span className="text-sm font-semibold text-white">
            {stats ? `${stats.open_cases} / ${stats.in_progress_cases}` : '—'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-white/60">Closed Cases</span>
          <span className="text-sm font-semibold text-white">{stats?.closed_cases ?? '—'}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-white/60">Experience</span>
          <span className="text-sm font-semibold text-white">
            {profile.years_of_experience != null ? `${profile.years_of_experience} years` : 'Not set'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-white/60">Consultation Fee</span>
          <span className="text-sm font-semibold text-white">{formatFee(profile.consultation_fee)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-white/60">Rating</span>
          <span className="text-sm font-semibold text-[#FFCA40]">
            ⭐ {profile.rating.toFixed(1)}
            <span className="text-white/50"> ({profile.total_reviews})</span>
          </span>
        </div>
      </div>
    </div>
  );
}
