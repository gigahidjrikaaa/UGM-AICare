"use client";

import { memo } from "react";
import type { IconType } from "react-icons";
import { StatusChip, type ChipTone } from "@/components/ui/admin/kit";

const AUTOPILOT_STATUS_TONES: Record<string, ChipTone> = {
  awaiting_approval: "amber",
  approved: "emerald",
  rejected: "red",
  running: "blue",
  confirmed: "violet",
  failed: "red",
  executed: "emerald",
};

const RISK_TONES: Record<string, ChipTone> = {
  high: "red",
  medium: "amber",
  low: "emerald",
};

export const AutopilotStatusBadge = memo(function AutopilotStatusBadge({
  status,
}: {
  status: string;
}) {
  const tone = AUTOPILOT_STATUS_TONES[status] ?? "slate";
  return (
    <StatusChip
      tone={tone}
      label={status.replace("_", " ").toUpperCase()}
      className="py-0.5 font-medium"
    />
  );
});

export const AutopilotRiskBadge = memo(function AutopilotRiskBadge({
  level,
}: {
  level: string;
}) {
  const tone = RISK_TONES[level.toLowerCase()] ?? "slate";
  return (
    <StatusChip
      tone={tone}
      label={level.toUpperCase()}
      className="rounded px-2 py-0.5"
    />
  );
});

export interface FilterTabProps {
  value: string;
  label: string;
  icon: IconType;
  count?: number;
  isActive: boolean;
  onSelect: (value: string) => void;
}

export const FilterTab = memo(function FilterTab({
  value,
  label,
  icon: Icon,
  count,
  isActive,
  onSelect,
}: FilterTabProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className={`flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
        isActive
          ? "border-[#FFCA40] text-[#FFCA40]"
          : "border-transparent text-white/60 hover:border-white/20 hover:text-white"
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
      {count !== undefined && (
        <span
          className={`ml-1 rounded-full px-1.5 py-0.5 text-xs ${
            isActive ? "bg-[#FFCA40]/10 text-[#FFCA40]" : "bg-white/10 text-white/60"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
});
