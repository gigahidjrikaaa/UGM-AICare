'use client';

import React from 'react';
import { FiSearch } from 'react-icons/fi';

interface ConversationFiltersPanelProps {
  sessionSearch: string;
  onSessionSearchChange: (value: string) => void;
  userSearch: string;
  onUserSearchChange: (value: string) => void;
  dateFrom: string;
  onDateFromChange: (value: string) => void;
  dateTo: string;
  onDateToChange: (value: string) => void;
  onClearFilters: () => void;
  selectedUserHash: string | null;
  selectedUserTotalCount: number;
  overviewTotalCount: number;
}

export const ConversationFiltersPanel = React.memo(function ConversationFiltersPanel({
  sessionSearch,
  onSessionSearchChange,
  userSearch,
  onUserSearchChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  onClearFilters,
  selectedUserHash,
  selectedUserTotalCount,
  overviewTotalCount,
}: ConversationFiltersPanelProps) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="conversation-filter-session"
            className="mb-2 block text-[11px] uppercase tracking-wider text-white/50"
          >
            Session Search
          </label>
          <div className="relative">
            <FiSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/30" />
            <input
              id="conversation-filter-session"
              type="text"
              value={sessionSearch}
              onChange={(event) => onSessionSearchChange(event.target.value)}
              placeholder="Session ID"
              className="w-full rounded-lg border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#FFCA40]/40 focus:ring-1 focus:ring-[#FFCA40]/20"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="conversation-filter-user"
            className="mb-2 block text-[11px] uppercase tracking-wider text-white/50"
          >
            User Hash
          </label>
          <input
            id="conversation-filter-user"
            type="text"
            value={userSearch}
            onChange={(event) => onUserSearchChange(event.target.value)}
            placeholder="Search user hash"
            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#FFCA40]/40 focus:ring-1 focus:ring-[#FFCA40]/20"
          />
        </div>

        <div>
          <label
            htmlFor="conversation-filter-from"
            className="mb-2 block text-[11px] uppercase tracking-wider text-white/50"
          >
            From Date
          </label>
          <input
            id="conversation-filter-from"
            type="date"
            value={dateFrom}
            onChange={(event) => onDateFromChange(event.target.value)}
            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none transition focus:border-[#FFCA40]/40 focus:ring-1 focus:ring-[#FFCA40]/20"
          />
        </div>

        <div>
          <label
            htmlFor="conversation-filter-to"
            className="mb-2 block text-[11px] uppercase tracking-wider text-white/50"
          >
            To Date
          </label>
          <input
            id="conversation-filter-to"
            type="date"
            value={dateTo}
            onChange={(event) => onDateToChange(event.target.value)}
            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none transition focus:border-[#FFCA40]/40 focus:ring-1 focus:ring-[#FFCA40]/20"
          />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
        <button
          type="button"
          onClick={onClearFilters}
          className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/65 transition-colors hover:bg-white/10"
        >
          Clear All
        </button>
        <span className="text-[11px] text-white/45">
          {selectedUserHash
            ? `${selectedUserTotalCount.toLocaleString()} sessions for selected user`
            : `${overviewTotalCount.toLocaleString()} total sessions`}
        </span>
      </div>
    </div>
  );
});
