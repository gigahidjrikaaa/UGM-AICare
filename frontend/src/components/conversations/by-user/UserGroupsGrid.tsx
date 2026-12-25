'use client';

import React from 'react';
import { FiClock, FiUsers } from 'react-icons/fi';
import { formatAgo, type UserConversationGroup } from './types';

interface UserGroupCardProps {
  group: UserConversationGroup;
  onSelect: (userHash: string) => void;
}

const UserGroupCard = React.memo(function UserGroupCard({ group, onSelect }: UserGroupCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(group.userHash)}
      className="group rounded-xl border border-white/10 bg-linear-to-br from-white/5 to-white/2 p-4 text-left transition hover:-translate-y-0.5 hover:border-[#FFCA40]/35 hover:bg-white/8"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-white/45">User Hash</p>
          <p className="font-mono text-sm text-white/85">{group.userHash}</p>
        </div>
        <span className="rounded-full border border-[#FFCA40]/30 bg-[#FFCA40]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#FFCA40]">
          {group.sessions.length} sessions
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-white/10 bg-white/4 p-2.5">
          <p className="text-[10px] uppercase tracking-wider text-white/45">Messages</p>
          <p className="text-sm font-semibold text-white">{group.totalMessages.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/4 p-2.5">
          <p className="text-[10px] uppercase tracking-wider text-white/45">Open Flags</p>
          <p className="text-sm font-semibold text-white">{group.openFlagCount.toLocaleString()}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-white/50">
        <span className="inline-flex items-center gap-1">
          <FiClock className="h-3 w-3" />
          {formatAgo(group.lastActivityIso)}
        </span>
        <span className="font-medium text-[#FFCA40] transition group-hover:text-[#ffd970]">
          View Sessions
        </span>
      </div>
    </button>
  );
});

interface UserGroupsGridProps {
  groupedUsers: UserConversationGroup[];
  loading: boolean;
  page: number;
  totalPages: number;
  onSelectUser: (userHash: string) => void;
  onPageChange: (page: number) => void;
}

export function UserGroupsGrid({
  groupedUsers,
  loading,
  page,
  totalPages,
  onSelectUser,
  onPageChange,
}: UserGroupsGridProps) {
  return (
    <>
      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <h2 className="text-sm font-semibold text-white">User Groups</h2>
        <p className="mt-1 text-xs text-white/50">
          Select a user to open their session list. Showing {groupedUsers.length} users from this result set.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-36 animate-pulse rounded-xl border border-white/10 bg-white/5" />
          ))}
        </div>
      ) : groupedUsers.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-white/5 p-12 text-center">
          <FiUsers className="mx-auto mb-3 h-10 w-10 text-white/20" />
          <p className="text-sm text-white/55">No users found for the current filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groupedUsers.map((group) => (
            <UserGroupCard key={group.userHash} group={group} onSelect={onSelectUser} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page === 1}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/70 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-white/55">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/70 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
