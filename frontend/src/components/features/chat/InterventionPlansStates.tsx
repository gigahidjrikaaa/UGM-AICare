'use client';

import React from 'react';
import {
  Sparkles,
  RefreshCw,
  AlertCircle,
  Lightbulb,
} from 'lucide-react';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';

export function InterventionPlansLoading() {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[#FFCA40]/25 bg-[#FFCA40]/12">
        <RefreshCw
          className="h-5 w-5 animate-spin text-[#FFCA40] motion-reduce:animate-none"
          aria-hidden="true"
        />
      </div>
      <p className="text-xs text-slate-400">Memuat rencana...</p>
    </div>
  );
}

export function InterventionPlansError({
  message,
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center py-12 text-center"
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#E88D72]/35 bg-[#E88D72]/13">
        <AlertCircle className="h-5 w-5 text-[#E88D72]" aria-hidden="true" />
      </div>
      <p className="mb-1 text-xs font-medium text-[#F7C6B6]">
        Gagal memuat rencana
      </p>
      <p className="mb-4 px-4 text-[11px] leading-relaxed text-slate-400">
        {message || 'Silakan coba lagi.'}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className={`min-h-10 rounded-xl border border-[#FFCA40]/30 bg-[#FFCA40]/12 px-4 py-2 text-xs font-medium text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFCA40]/20 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
      >
        Coba Lagi
      </button>
    </div>
  );
}

export function InterventionPlansEmpty() {
  return (
    <div className="flex flex-col items-center justify-center px-3 py-10 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-[#021029]">
        <Sparkles className="h-5 w-5 text-[#8BB8E8]" aria-hidden="true" />
      </div>
      <h3 className="mb-1.5 text-xs font-semibold text-[#F8FAFC]">
        Belum Ada Rencana
      </h3>
      <p className="mb-4 text-[11px] leading-relaxed text-slate-400">
        Aika akan menyiapkan langkah dukungan saat kamu membutuhkannya.
      </p>
      <div className="rounded-xl border border-[#FFCA40]/25 bg-[#FFCA40]/10 p-3">
        <div className="flex items-start gap-2">
          <Lightbulb
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FFCA40]"
            aria-hidden="true"
          />
          <p className="text-left text-[11px] leading-relaxed text-slate-300">
            Coba cerita ke Aika, misalnya{' '}
            <span className="font-medium text-[#FFCA40]">
              &ldquo;Aku lagi kewalahan&rdquo;
            </span>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
