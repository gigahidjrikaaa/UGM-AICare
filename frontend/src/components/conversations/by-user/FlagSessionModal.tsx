'use client';

import React from 'react';

interface FlagSessionModalProps {
  isOpen: boolean;
  sessionId: string | null;
  reason: string;
  tags: string;
  onReasonChange: (value: string) => void;
  onTagsChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export function FlagSessionModal({
  isOpen,
  sessionId,
  reason,
  tags,
  onReasonChange,
  onTagsChange,
  onClose,
  onSubmit,
}: FlagSessionModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-xl border border-white/15 bg-[#001030] p-6 shadow-2xl">
        <h3 className="mb-4 text-base font-semibold text-white">Flag Session</h3>

        <div className="mb-4 space-y-3">
          <div>
            <label htmlFor="flag-session" className="mb-1.5 block text-[11px] uppercase tracking-wider text-white/50">
              Session
            </label>
            <input
              id="flag-session"
              value={sessionId || ''}
              readOnly
              className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-mono text-white/80"
            />
          </div>

          <div>
            <label htmlFor="flag-reason" className="mb-1.5 block text-[11px] uppercase tracking-wider text-white/50">
              Reason
            </label>
            <textarea
              id="flag-reason"
              rows={3}
              value={reason}
              onChange={(event) => onReasonChange(event.target.value)}
              placeholder="Describe why this session should be reviewed"
              className="w-full resize-none rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#FFCA40]/40 focus:ring-1 focus:ring-[#FFCA40]/20"
            />
          </div>

          <div>
            <label htmlFor="flag-tags" className="mb-1.5 block text-[11px] uppercase tracking-wider text-white/50">
              Tags
            </label>
            <input
              id="flag-tags"
              value={tags}
              onChange={(event) => onTagsChange(event.target.value)}
              placeholder="risk, escalation, urgent"
              className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#FFCA40]/40 focus:ring-1 focus:ring-[#FFCA40]/20"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-white/65 transition-colors hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSubmit}
            className="rounded-lg border border-red-500/30 bg-red-500/15 px-4 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/25"
          >
            Flag Session
          </button>
        </div>
      </div>
    </div>
  );
}
