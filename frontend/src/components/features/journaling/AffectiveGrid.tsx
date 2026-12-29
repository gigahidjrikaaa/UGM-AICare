"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { FOCUS_RING } from '@/lib/designSystem';

interface AffectiveGridProps {
  valence: number | null;
  arousal: number | null;
  onChange: (valence: number, arousal: number) => void;
  disabled?: boolean;
}

const getAffectiveLabel = (v: number, a: number) => {
  if (v === 0 && a === 0) return 'Neutral';

  if (v >= 0 && a >= 0) {
    return a > v ? 'Alert / Energized' : 'Content / Steady';
  }
  if (v < 0 && a >= 0) {
    return a > Math.abs(v) ? 'Tense / Strained' : 'Stressed / Heavy';
  }
  if (v < 0 && a < 0) {
    return Math.abs(a) > Math.abs(v) ? 'Tired / Low' : 'Reflective / Down';
  }
  return Math.abs(a) > v ? 'Calm / Rested' : 'Grounded / Peaceful';
};

export default function AffectiveGrid({
  valence,
  arousal,
  onChange,
  disabled,
}: AffectiveGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handlePointerAction = useCallback(
    (e: React.PointerEvent | PointerEvent) => {
      if (disabled || !gridRef.current) return;

      const rect = gridRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const v = Math.max(-1, Math.min(1, (x / rect.width) * 2 - 1));
      const a = Math.max(-1, Math.min(1, 1 - (y / rect.height) * 2));

      onChange(parseFloat(v.toFixed(2)), parseFloat(a.toFixed(2)));
    },
    [disabled, onChange],
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      setIsDragging(true);
      handlePointerAction(e);
    },
    [handlePointerAction],
  );

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (isDragging) handlePointerAction(e);
    };
    const handlePointerUp = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
    }
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [handlePointerAction, isDragging]);

  const displayValence = valence ?? 0;
  const displayArousal = arousal ?? 0;

  return (
    <div className="flex w-full flex-col items-center space-y-3.5">
      <div
        ref={gridRef}
        onPointerDown={onPointerDown}
        role="application"
        aria-label="Affective mood grid"
        tabIndex={disabled ? -1 : 0}
        className={`relative aspect-square w-full max-w-[248px] cursor-crosshair overflow-hidden rounded-xl border border-white/12 bg-[#021029] ${FOCUS_RING} ${
          disabled ? 'cursor-not-allowed opacity-50' : ''
        }`}
      >
        {/* Hairline Axes */}
        <div className="absolute left-0 right-0 top-1/2 h-px bg-white/12" aria-hidden="true" />
        <div className="absolute bottom-0 left-1/2 top-0 w-px bg-white/12" aria-hidden="true" />

        {/* Axis Labels */}
        <span className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          High Energy
        </span>
        <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Low Energy
        </span>
        <span className="pointer-events-none absolute right-2 top-1/2 origin-right -translate-y-1/2 translate-x-1/2 rotate-90 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Positive
        </span>
        <span className="pointer-events-none absolute left-2 top-1/2 origin-left -translate-x-1/2 -translate-y-1/2 -rotate-90 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Negative
        </span>

        {/* Quadrant Cues (1:1 Sanctuary mood palette) */}
        <span className="pointer-events-none absolute right-3.5 top-4 text-[10px] font-medium text-[#FFCA40]/50">
          Alert
        </span>
        <span className="pointer-events-none absolute left-3.5 top-4 text-[10px] font-medium text-[#E88D72]/55">
          Strained
        </span>
        <span className="pointer-events-none absolute bottom-4 left-3.5 text-[10px] font-medium text-[#8BB8E8]/55">
          Reflective
        </span>
        <span className="pointer-events-none absolute bottom-4 right-3.5 text-[10px] font-medium text-[#6EC4A7]/60">
          Calm
        </span>

        {/* Active Marker */}
        <div
          className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-[#021029] bg-[#FFCA40] shadow-[0_0_12px_rgba(255,202,64,0.45)] transition-transform duration-75 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
          style={{
            left: `${(displayValence + 1) * 50}%`,
            bottom: `${(displayArousal + 1) * 50}%`,
          }}
        />
      </div>

      <div className="text-center">
        <p className="text-sm font-semibold text-[#F8FAFC]">
          {valence !== null
            ? getAffectiveLabel(displayValence, displayArousal)
            : 'Tap the grid to set how you feel'}
        </p>
        <p className="mt-0.5 text-[11px] uppercase tracking-wider text-slate-400 tabular-nums">
          Valence {displayValence} · Arousal {displayArousal}
        </p>
      </div>
    </div>
  );
}
