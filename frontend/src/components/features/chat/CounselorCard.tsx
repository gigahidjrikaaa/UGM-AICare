import React, { memo } from 'react';
import { FiStar, FiClock, FiCheck } from 'react-icons/fi';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';

export interface Counselor {
  id: number;
  name: string;
  specialization: string;
  bio?: string;
  years_of_experience: number;
  languages: string[];
  rating: number;
  total_reviews: number;
  consultation_fee: number;
  has_availability: boolean;
}

export interface CounselorCardProps {
  counselor: Counselor;
  onSelect: (counselor: Counselor) => void;
}

const CounselorCard = memo(function CounselorCard({
  counselor,
  onSelect,
}: CounselorCardProps) {
  return (
    <div
      className={`w-64 shrink-0 rounded-xl border border-white/10 bg-[#04112E]/95 p-4 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 ${SANCTUARY_MOTION.surface}`}
    >
      <div className="mb-3 flex items-start justify-between">
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#8BB8E8]/35 bg-[#8BB8E8]/15 text-base font-semibold text-[#8BB8E8]">
          {counselor.name.charAt(0)}
        </div>
        {counselor.has_availability && (
          <span className="rounded-lg border border-[#6EC4A7]/30 bg-[#6EC4A7]/12 px-2 py-0.5 text-[10px] font-medium text-[#6EC4A7]">
            Tersedia
          </span>
        )}
      </div>

      <h4
        className="mb-1 line-clamp-1 text-sm font-semibold text-[#F8FAFC]"
        title={counselor.name}
      >
        {counselor.name}
      </h4>
      <p className="mb-2.5 line-clamp-1 text-xs text-slate-400">
        {counselor.specialization}
      </p>

      <div className="mb-3.5 flex items-center gap-3 font-mono text-[11px] tabular-nums text-slate-300">
        <div className="flex items-center gap-1">
          <FiStar className="h-3 w-3 text-[#FFCA40]" aria-hidden="true" />
          <span>
            {counselor.rating} ({counselor.total_reviews})
          </span>
        </div>
        <div className="flex items-center gap-1">
          <FiClock className="h-3 w-3 text-slate-400" aria-hidden="true" />
          <span>{counselor.years_of_experience} thn</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onSelect(counselor)}
        className={`flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#FFCA40] py-2 text-xs font-semibold text-[#000B1F] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
      >
        Pilih Konselor
        <FiCheck className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
});

export default CounselorCard;
