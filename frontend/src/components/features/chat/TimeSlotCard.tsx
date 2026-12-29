import React, { memo } from 'react';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';

export interface TimeSlot {
  datetime: string;
  day_name: string;
  time_label: string;
  reason: string;
}

export interface TimeSlotCardProps {
  slot: TimeSlot;
  onSelect: (slot: TimeSlot) => void;
}

const TimeSlotCard = memo(function TimeSlotCard({ slot, onSelect }: TimeSlotCardProps) {
  const dateObj = new Date(slot.datetime);
  const dateStr = dateObj.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });

  return (
    <div
      className={`w-56 shrink-0 rounded-xl border border-white/10 bg-[#04112E]/95 p-3.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 ${SANCTUARY_MOTION.surface}`}
    >
      <div className="mb-2.5 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg border border-[#FFCA40]/30 bg-[#FFCA40]/12 font-mono tabular-nums text-[#FFCA40]">
          <span className="text-[10px] font-semibold uppercase">
            {slot.day_name.substring(0, 3)}
          </span>
          <span className="text-sm font-bold leading-none">
            {dateObj.getDate()}
          </span>
        </div>
        <div>
          <div className="font-mono text-sm font-medium tabular-nums text-[#F8FAFC]">
            {slot.time_label}
          </div>
          <div className="text-xs text-slate-400">{dateStr}</div>
        </div>
      </div>

      <p className="mb-3 line-clamp-2 text-[11px] italic leading-relaxed text-slate-400">
        &ldquo;{slot.reason}&rdquo;
      </p>

      <button
        type="button"
        onClick={() => onSelect(slot)}
        className={`flex min-h-10 w-full items-center justify-center rounded-xl border border-white/15 bg-[#071A42] py-2 text-xs font-semibold text-[#F8FAFC] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/45 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFCA40]/12 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFCA40] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
      >
        Pilih Waktu
      </button>
    </div>
  );
});

export default TimeSlotCard;
