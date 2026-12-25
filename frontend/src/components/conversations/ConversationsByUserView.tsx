'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiAlertTriangle, FiDownload, FiFilter, FiMessageSquare } from 'react-icons/fi';
import { apiCall, authenticatedFetch } from '@/utils/adminApi';
import { AdminErrorBanner, AdminPageHeader } from '@/components/ui/admin/kit';
import { ConversationFiltersPanel } from './by-user/ConversationFiltersPanel';
import { ConversationStatsGrid } from './by-user/ConversationStatsGrid';
import { FlagSessionModal } from './by-user/FlagSessionModal';
import { UserGroupsGrid } from './by-user/UserGroupsGrid';
import { UserSessionsTable } from './by-user/UserSessionsTable';
import {
  buildSessionsQuery,
  buildUserGroups,
  OVERVIEW_PAGE_SIZE,
  USER_SESSIONS_PAGE_SIZE,
  type ConversationsByUserViewProps,
  type ConversationSession,
  type ConversationsResponse,
  type ConversationStats,
  type FetchSessionsParams,
  type SessionsResponse,
  type UserConversationGroup,
} from './by-user/types';

export type { ConversationsByUserViewProps };

export function ConversationsByUserView({
  portal,
  title,
  subtitle,
  onOpenSession,
  allowFlagging = false,
}: ConversationsByUserViewProps) {
  const apiPrefix = portal === 'counselor' ? '/api/v1/counselor' : '/api/v1/admin';

  const fetchSessions = useCallback(
    async (params: FetchSessionsParams) => {
      const query = buildSessionsQuery(params);
      return apiCall<SessionsResponse>(`${apiPrefix}/conversation-sessions?${query}`);
    },
    [apiPrefix],
  );

  const fetchStats = useCallback(async () => {
    if (portal === 'counselor') {
      return apiCall<ConversationStats>(`${apiPrefix}/conversation-sessions/stats`);
    }
    const response = await apiCall<ConversationsResponse>(`${apiPrefix}/conversations?page=1&limit=1`);
    return response.stats;
  }, [apiPrefix, portal]);

  const [stats, setStats] = useState<ConversationStats | null>(null);
  const [overviewSessions, setOverviewSessions] = useState<ConversationSession[]>([]);
  const [overviewTotalCount, setOverviewTotalCount] = useState(0);
  const [overviewPage, setOverviewPage] = useState(1);

  const [selectedUserHash, setSelectedUserHash] = useState<string | null>(null);
  const [selectedUserSessions, setSelectedUserSessions] = useState<ConversationSession[]>([]);
  const [selectedUserTotalCount, setSelectedUserTotalCount] = useState(0);
  const [selectedUserPage, setSelectedUserPage] = useState(1);

  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingUserSessions, setLoadingUserSessions] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sessionSearch, setSessionSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [flagOpen, setFlagOpen] = useState(false);
  const [flagSessionId, setFlagSessionId] = useState<string | null>(null);
  const [flagReason, setFlagReason] = useState('');
  const [flagTags, setFlagTags] = useState('');

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    setError(null);
    try {
      const [sessionsData, statsData] = await Promise.all([
        fetchSessions({
          page: overviewPage,
          limit: OVERVIEW_PAGE_SIZE,
          session_search: sessionSearch || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        }),
        fetchStats(),
      ]);
      setOverviewSessions(sessionsData.sessions);
      setOverviewTotalCount(sessionsData.total_count);
      setStats(statsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load conversations');
    } finally {
      setLoadingOverview(false);
    }
  }, [dateFrom, dateTo, fetchSessions, fetchStats, overviewPage, sessionSearch]);

  const loadSelectedUserSessions = useCallback(async () => {
    if (!selectedUserHash) return;
    setLoadingUserSessions(true);
    setError(null);
    try {
      const sessionsData = await fetchSessions({
        page: selectedUserPage,
        limit: USER_SESSIONS_PAGE_SIZE,
        session_search: sessionSearch || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        user_id_hash: selectedUserHash,
      });
      setSelectedUserSessions(sessionsData.sessions);
      setSelectedUserTotalCount(sessionsData.total_count);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load user sessions');
    } finally {
      setLoadingUserSessions(false);
    }
  }, [dateFrom, dateTo, fetchSessions, selectedUserHash, selectedUserPage, sessionSearch]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (selectedUserHash) {
      loadSelectedUserSessions();
    }
  }, [selectedUserHash, loadSelectedUserSessions]);

  const groupedUsers = useMemo(() => {
    const groups = buildUserGroups(overviewSessions);
    if (!userSearch.trim()) return groups;
    const needle = userSearch.trim().toLowerCase();
    return groups.filter((group) => group.userHash.toLowerCase().includes(needle));
  }, [overviewSessions, userSearch]);

  const selectedUserSummary = useMemo(() => {
    if (!selectedUserHash) return null;
    const fromOverview = groupedUsers.find((group) => group.userHash === selectedUserHash);
    if (fromOverview) return fromOverview;
    if (selectedUserSessions.length === 0) return null;

    return {
      userHash: selectedUserHash,
      sessions: selectedUserSessions,
      totalMessages: selectedUserSessions.reduce((sum, s) => sum + s.message_count, 0),
      openFlagCount: selectedUserSessions.reduce((sum, s) => sum + (s.open_flag_count || 0), 0),
      lastActivityIso: selectedUserSessions[0].last_time,
    } satisfies UserConversationGroup;
  }, [groupedUsers, selectedUserHash, selectedUserSessions]);

  const overviewTotalPages = Math.ceil(overviewTotalCount / OVERVIEW_PAGE_SIZE);
  const selectedUserTotalPages = Math.ceil(selectedUserTotalCount / USER_SESSIONS_PAGE_SIZE);
  const filterCount = [sessionSearch, userSearch, dateFrom, dateTo].filter(Boolean).length;

  const clearFilters = useCallback(() => {
    setSessionSearch('');
    setUserSearch('');
    setDateFrom('');
    setDateTo('');
    setOverviewPage(1);
    setSelectedUserPage(1);
  }, []);

  const handleSelectUser = useCallback((userHash: string) => {
    setSelectedUserHash(userHash);
    setSelectedUserPage(1);
  }, []);

  const handleBackToUsers = useCallback(() => {
    setSelectedUserHash(null);
    setSelectedUserPage(1);
  }, []);

  const openFlagModal = useCallback(
    (sessionId: string) => {
      if (!allowFlagging) return;
      setFlagSessionId(sessionId);
      setFlagReason('');
      setFlagTags('');
      setFlagOpen(true);
    },
    [allowFlagging],
  );

  const submitFlag = useCallback(async () => {
    if (!flagSessionId) return;
    try {
      const tags = flagTags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);

      await apiCall(`${apiPrefix}/conversations/session/${flagSessionId}/flag`, {
        method: 'POST',
        body: JSON.stringify({
          reason: flagReason || undefined,
          tags: tags.length ? tags : undefined,
        }),
      });

      toast.success('Session flagged successfully');
      setFlagOpen(false);
      await loadSelectedUserSessions();
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to flag session');
    }
  }, [apiPrefix, flagReason, flagSessionId, flagTags, loadOverview, loadSelectedUserSessions]);

  const handleExport = useCallback(async () => {
    try {
      const base = process.env.NEXT_PUBLIC_API_URL || '';
      const query = new URLSearchParams();
      if (sessionSearch) query.append('session_search', sessionSearch);
      if (dateFrom) query.append('date_from', dateFrom);
      if (dateTo) query.append('date_to', dateTo);
      if (selectedUserHash) query.append('user_id_hash', selectedUserHash);

      const response = await authenticatedFetch(
        `${base}${apiPrefix}/conversation-sessions/export.csv?${query.toString()}`,
      );
      const text = await response.text();
      const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = selectedUserHash
        ? `conversations_${selectedUserHash.slice(0, 10)}.csv`
        : 'conversations_export.csv';

      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Export downloaded');
    } catch {
      toast.error('Export failed');
    }
  }, [apiPrefix, dateFrom, dateTo, selectedUserHash, sessionSearch]);

  if (error) {
    return (
      <div className="flex min-h-105 items-center justify-center">
        <div className="max-w-lg space-y-3 text-center">
          <FiAlertTriangle className="mx-auto h-9 w-9 text-red-400" />
          <AdminErrorBanner
            message={error}
            onRetry={selectedUserHash ? loadSelectedUserSessions : loadOverview}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={<FiMessageSquare className="h-7 w-7" />}
        title={title}
        subtitle={subtitle}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-white/70 transition-colors hover:bg-white/10"
            >
              <FiDownload className="h-3.5 w-3.5" />
              Export
            </button>
            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                showFilters || filterCount > 0
                  ? 'border border-[#FFCA40]/30 bg-[#FFCA40]/15 text-[#FFCA40]'
                  : 'border border-white/10 bg-white/5 text-white/70 hover:bg-white/10'
              }`}
            >
              <FiFilter className="h-3.5 w-3.5" />
              Filters
              {filterCount > 0 && (
                <span className="rounded bg-[#FFCA40] px-1.5 py-0.5 text-[10px] font-bold text-[#001D58]">
                  {filterCount}
                </span>
              )}
            </button>
          </div>
        }
      />

      {stats && <ConversationStatsGrid stats={stats} />}

      {showFilters && (
        <ConversationFiltersPanel
          sessionSearch={sessionSearch}
          onSessionSearchChange={setSessionSearch}
          userSearch={userSearch}
          onUserSearchChange={setUserSearch}
          dateFrom={dateFrom}
          onDateFromChange={setDateFrom}
          dateTo={dateTo}
          onDateToChange={setDateTo}
          onClearFilters={clearFilters}
          selectedUserHash={selectedUserHash}
          selectedUserTotalCount={selectedUserTotalCount}
          overviewTotalCount={overviewTotalCount}
        />
      )}

      {!selectedUserHash ? (
        <UserGroupsGrid
          groupedUsers={groupedUsers}
          loading={loadingOverview}
          page={overviewPage}
          totalPages={overviewTotalPages}
          onSelectUser={handleSelectUser}
          onPageChange={setOverviewPage}
        />
      ) : (
        <UserSessionsTable
          selectedUserHash={selectedUserHash}
          selectedUserTotalCount={selectedUserTotalCount}
          selectedUserSummary={selectedUserSummary}
          sessions={selectedUserSessions}
          loading={loadingUserSessions}
          page={selectedUserPage}
          totalPages={selectedUserTotalPages}
          allowFlagging={allowFlagging}
          onBack={handleBackToUsers}
          onOpenFlagModal={openFlagModal}
          onOpenSession={onOpenSession}
          onPageChange={setSelectedUserPage}
        />
      )}

      {allowFlagging && (
        <FlagSessionModal
          isOpen={flagOpen}
          sessionId={flagSessionId}
          reason={flagReason}
          tags={flagTags}
          onReasonChange={setFlagReason}
          onTagsChange={setFlagTags}
          onClose={() => setFlagOpen(false)}
          onSubmit={submitFlag}
        />
      )}

      <div className="h-2" />

      {portal === 'counselor' && (
        <p className="text-xs text-white/45">
          Counselors can review grouped session metadata here. Flagging and detailed transcript management remain available in the admin workflow.
        </p>
      )}
    </div>
  );
}
