"use client";

import React from "react";
import clsx from "clsx";
import { format } from "date-fns";
import {
  FiActivity,
  FiAward,
  FiBookOpen,
  FiCalendar,
  FiMessageCircle,
} from "react-icons/fi";

import EarnedBadgesDisplay from "@/components/ui/EarnedBadgesDisplay";
import type { TimelineEntry } from "@/types/profile";

import {
  TIMELINE_FILTER_OPTIONS,
  TIMELINE_PREVIEW_COUNT,
  type TimelineFilter,
  type TimelineProps,
} from "../types";

const timelineIcons: Record<string, React.JSX.Element> = {
  journal: <FiBookOpen className="h-4 w-4" />,
  conversation: <FiMessageCircle className="h-4 w-4" />,
  appointment: <FiCalendar className="h-4 w-4" />,
  badge: <FiAward className="h-4 w-4" />,
};

const timelineLabels: Record<string, string> = {
  journal: "Journal entry",
  conversation: "Conversation",
  appointment: "Appointment",
  badge: "Badge achieved",
};

const TimelineList = React.memo(function TimelineList({
  entries,
  isExpanded,
  onToggle,
  initialCount = TIMELINE_PREVIEW_COUNT,
  emptyMessage,
}: TimelineProps) {
  if (!entries.length) {
    return (
      <p className="text-white/60">
        {emptyMessage ?? "No activity recorded yet. Your first journal entry or conversation will appear here."}
      </p>
    );
  }

  const hasMore = entries.length > initialCount;
  const displayedEntries = isExpanded || !hasMore ? entries : entries.slice(0, initialCount);

  return (
    <div className="space-y-6">
      <ol className="relative space-y-6 border-l border-white/10 pl-6">
        {displayedEntries.map((entry: TimelineEntry, index: number) => {
          const icon = timelineIcons[entry.kind] ?? <FiActivity className="h-4 w-4" />;
          const timestamp = format(new Date(entry.timestamp), "PPpp");
          const label = timelineLabels[entry.kind] ?? entry.kind;

          return (
            <li key={`${entry.kind}-${entry.timestamp}-${index}`} className="relative">
              <span className="absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full bg-[#FFCA40]/90 text-[#001D58]">
                {icon}
              </span>
              <div className="rounded-xl bg-white/5 p-4 shadow-sm ring-1 ring-white/10 backdrop-blur">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-white">{entry.title}</p>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-xs uppercase tracking-wide text-white/70">
                    {label}
                  </span>
                </div>
                {entry.description && (
                  <p className="mt-2 text-sm leading-relaxed text-white/70">{entry.description}</p>
                )}
                <p className="mt-3 text-xs uppercase tracking-wide text-white/40">{timestamp}</p>
              </div>
            </li>
          );
        })}
      </ol>

      {hasMore && (
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-xs font-medium uppercase tracking-wide text-white transition hover:border-[#FFCA40] hover:text-[#FFCA40]"
        >
          {isExpanded ? "Show fewer events" : "Show more events"}
        </button>
      )}
    </div>
  );
});

interface ActivityTabProps {
  timelineFilter: TimelineFilter;
  onFilterChange: (filter: TimelineFilter) => void;
  filteredTimeline: TimelineEntry[];
  showAllTimelineEntries: boolean;
  onToggleTimeline: () => void;
}

export const ActivityTab = React.memo(function ActivityTab({
  timelineFilter,
  onFilterChange,
  filteredTimeline,
  showAllTimelineEntries,
  onToggleTimeline,
}: ActivityTabProps) {
  const timelineEmptyMessage =
    timelineFilter === "all" ? undefined : "No activity matches this filter yet.";

  return (
    <>
      <section className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur">
        <EarnedBadgesDisplay />
      </section>

      <section className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-semibold text-white">
              <FiActivity className="h-5 w-5 text-[#FFCA40]" />
              Activity timeline
            </h2>
            <p className="text-sm text-white/60">
              Review your latest appointments, conversations, and wellbeing milestones.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {TIMELINE_FILTER_OPTIONS.map((option) => {
              const isActive = timelineFilter === option.value;
              const ariaCurrent = isActive ? "true" : undefined;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-current={ariaCurrent}
                  onClick={() => onFilterChange(option.value)}
                  className={clsx(
                    "inline-flex items-center gap-2 rounded-full border px-3 py-1 font-semibold uppercase tracking-wide transition",
                    isActive
                      ? "border-[#FFCA40] bg-[#FFCA40] text-[#001D58]"
                      : "border-white/15 text-white/60 hover:border-[#FFCA40] hover:text-[#FFCA40]",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
        <TimelineList
          entries={filteredTimeline}
          isExpanded={showAllTimelineEntries}
          onToggle={onToggleTimeline}
          emptyMessage={timelineEmptyMessage}
        />
      </section>
    </>
  );
});
