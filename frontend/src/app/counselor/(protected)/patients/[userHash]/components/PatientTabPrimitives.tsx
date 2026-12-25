'use client';

import { FiAlertTriangle } from 'react-icons/fi';
import type { ScopeNoticeTone } from '../types';

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6 text-center">
      <FiAlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-2" />
      <p className="text-red-300 text-sm">{message}</p>
    </div>
  );
}

export function LoadingState() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((index) => (
        <div
          key={index}
          className="h-24 bg-white/5 animate-pulse rounded-xl border border-white/5"
        ></div>
      ))}
    </div>
  );
}

export function ScopeNotice({
  message,
  tone = 'neutral',
}: {
  message: string;
  tone?: ScopeNoticeTone;
}) {
  return (
    <div
      className={`mb-4 rounded-xl border px-4 py-3 text-xs ${
        tone === 'warning'
          ? 'border-amber-400/30 bg-amber-500/10 text-amber-100'
          : 'border-white/10 bg-white/5 text-white/65'
      }`}
    >
      {message}
    </div>
  );
}
