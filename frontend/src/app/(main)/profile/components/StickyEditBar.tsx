"use client";

import React from "react";
import clsx from "clsx";

interface StickyEditBarProps {
  hasFormChanges: boolean;
  isSavingProfile: boolean;
  onCancel: () => void;
  onSave: () => void;
}

export const StickyEditBar = React.memo(function StickyEditBar({
  hasFormChanges,
  isSavingProfile,
  onCancel,
  onSave,
}: StickyEditBarProps) {
  return (
    <div className="sticky bottom-4 z-30 mx-auto mt-6 w-fit">
      <div
        className={clsx(
          "flex items-center gap-3 rounded-full border px-5 py-2.5 shadow-2xl backdrop-blur-xl transition-colors",
          hasFormChanges
            ? "border-[#FFCA40]/50 bg-[#001D58]/95"
            : "border-white/15 bg-[#001D58]/80",
        )}
      >
        <span className="text-xs text-white/70">
          {hasFormChanges ? "You have unsaved changes" : "No changes yet"}
        </span>
        <button
          type="button"
          onClick={onCancel}
          disabled={isSavingProfile}
          className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold text-white transition hover:border-[#FFCA40] hover:text-[#FFCA40] disabled:opacity-70"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={isSavingProfile || !hasFormChanges}
          className="rounded-full bg-[#FFCA40] px-5 py-1.5 text-xs font-bold text-[#001D58] transition hover:bg-[#ffd45c] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSavingProfile ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
});
