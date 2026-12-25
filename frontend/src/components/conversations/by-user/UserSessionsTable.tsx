'use client';

import React from 'react';
import { FiAlertTriangle, FiArrowLeft } from 'react-icons/fi';
import { formatAgo, type ConversationSession, type UserConversationGroup } from './types';

interface SessionRowProps {
  session: ConversationSession;
  allowFlagging: boolean;
  onOpenFlagModal: (sessionId: string) => void;
  onOpenSession?: (sessionId: string) => void;
}

const SessionRow = React.memo(function SessionRow({
  session,
  allowFlagging,
  onOpenFlagModal,
  onOpenSession,
}: SessionRowProps) {
  const preview = session.last_text || session.last_preview || 'No content';

  return (
    <tr className="hover:bg-white/5 transition-colors">
      <td className="px-4 py-3.5">
        <span className="font-mono text-sm text-white/80">#{session.session_id.slice(0, 12)}</span>
      </td>
      <td className="max-w-lg px-4 py-3.5">
        <p className="line-clamp-1 text-sm text-white/70">{preview}</p>
      </td>
      <td className="px-4 py-3.5 text-center">
        <span className="rounded border border-blue-500/25 bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-300">
          {session.message_count}
        </span>
      </td>
      <td className="px-4 py-3.5 text-center">
        {session.open_flag_count && session.open_flag_count > 0 ? (
          <span className="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-300">
            <FiAlertTriangle className="h-3 w-3" />
            {session.open_flag_count}
          </span>
        ) : (
          <span className="text-xs text-white/30">--</span>
        )}
      </td>
      <td className="px-4 py-3.5 text-xs text-white/55">{formatAgo(session.last_time)}</td>
      <td className="px-4 py-3.5 text-right">
        <div className="flex items-center justify-end gap-1.5">
          {allowFlagging && (
            <button
              type="button"
              onClick={() => onOpenFlagModal(session.session_id)}
              className="rounded border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-white/70 transition-colors hover:border-red-400/30 hover:bg-red-500/15 hover:text-red-300"
            >
              Flag
            </button>
          )}
          {onOpenSession && (
            <button
              type="button"
              onClick={() => onOpenSession(session.session_id)}
              className="rounded border border-[#FFCA40]/30 bg-[#FFCA40]/15 px-2.5 py-1 text-[11px] font-medium text-[#FFCA40] transition-colors hover:bg-[#FFCA40]/25"
            >
              View
            </button>
          )}
        </div>
      </td>
    </tr>
  );
});

interface UserSessionsTableProps {
  selectedUserHash: string;
  selectedUserTotalCount: number;
  selectedUserSummary: UserConversationGroup | null;
  sessions: ConversationSession[];
  loading: boolean;
  page: number;
  totalPages: number;
  allowFlagging: boolean;
  onBack: () => void;
  onOpenFlagModal: (sessionId: string) => void;
  onOpenSession?: (sessionId: string) => void;
  onPageChange: (page: number) => void;
}

export function UserSessionsTable({
  selectedUserHash,
  selectedUserTotalCount,
  selectedUserSummary,
  sessions,
  loading,
  page,
  totalPages,
  allowFlagging,
  onBack,
  onOpenFlagModal,
  onOpenSession,
  onPageChange,
}: UserSessionsTableProps) {
  return (
    <>
      <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-white/65 transition hover:text-white"
            >
              <FiArrowLeft className="h-3.5 w-3.5" />
              Back to User Groups
            </button>
            <h2 className="text-base font-semibold text-white">Sessions for {selectedUserHash}</h2>
            <p className="mt-1 text-xs text-white/50">
              {selectedUserTotalCount.toLocaleString()} sessions matched for this user.
            </p>
          </div>

          {selectedUserSummary && (
            <div className="grid grid-cols-2 gap-3 text-right">
              <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-white/45">Messages</p>
                <p className="text-sm font-semibold text-white">
                  {selectedUserSummary.totalMessages.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-white/45">Open Flags</p>
                <p className="text-sm font-semibold text-white">
                  {selectedUserSummary.openFlagCount.toLocaleString()}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-white/50">Session</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-white/50">Last Message</th>
                <th className="px-4 py-3 text-center text-[11px] uppercase tracking-wider text-white/50">Msgs</th>
                <th className="px-4 py-3 text-center text-[11px] uppercase tracking-wider text-white/50">Flags</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-white/50">Last Activity</th>
                <th className="px-4 py-3 text-right text-[11px] uppercase tracking-wider text-white/50">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <tr key={index} className="animate-pulse">
                    <td className="px-4 py-3.5"><div className="h-4 w-28 rounded bg-white/5" /></td>
                    <td className="px-4 py-3.5"><div className="h-4 w-full rounded bg-white/5" /></td>
                    <td className="px-4 py-3.5"><div className="mx-auto h-4 w-8 rounded bg-white/5" /></td>
                    <td className="px-4 py-3.5"><div className="mx-auto h-4 w-8 rounded bg-white/5" /></td>
                    <td className="px-4 py-3.5"><div className="h-4 w-20 rounded bg-white/5" /></td>
                    <td className="px-4 py-3.5"><div className="ml-auto h-6 w-20 rounded bg-white/5" /></td>
                  </tr>
                ))
              ) : sessions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-14 text-center text-sm text-white/55">
                    No sessions found for this user and filter combination.
                  </td>
                </tr>
              ) : (
                sessions.map((session) => (
                  <SessionRow
                    key={session.session_id}
                    session={session}
                    allowFlagging={allowFlagging}
                    onOpenFlagModal={onOpenFlagModal}
                    onOpenSession={onOpenSession}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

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
