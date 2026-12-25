'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiFilter, FiRefreshCw, FiUsers } from 'react-icons/fi';
import { AdminPageHeader } from '@/components/ui/admin/kit';
import { apiCall } from '@/utils/adminApi';
import { CrmContactsTable } from './components/CrmContactsTable';
import { CrmFilterPanel, CrmStatsCards } from './components/CrmStatsAndFilters';
import {
  CRM_ITEMS_PER_PAGE,
  type CrmUser,
  type CrmUsersResponse,
  type CrmUserStats,
} from './components/crmTypes';

export default function AdminCRMPage() {
  const [users, setUsers] = useState<CrmUser[]>([]);
  const [stats, setStats] = useState<CrmUserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [activeOnly, setActiveOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [totalWithEmail, setTotalWithEmail] = useState(0);
  const [totalWithPhone, setTotalWithPhone] = useState(0);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: currentPage.toString(),
        limit: CRM_ITEMS_PER_PAGE.toString(),
        sort_by: 'last_activity_date',
        sort_order: 'desc',
        active_only: activeOnly.toString(),
        ...(searchTerm && { search: searchTerm }),
      });

      const data: CrmUsersResponse = await apiCall(
        `/api/v1/admin/users?${queryParams}`,
      );
      setUsers(data.users);
      setStats(data.stats);
      setTotalCount(data.total_count);
      setTotalWithEmail(data.users.filter((u) => u.email).length);
      setTotalWithPhone(data.users.filter((u) => u.phone).length);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, activeOnly]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      setCurrentPage(1);
    }, 500);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm]);

  const totalPages = Math.ceil(totalCount / CRM_ITEMS_PER_PAGE);

  if (loading && users.length === 0) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="mb-6 h-8 w-1/4 rounded bg-white/20" />
          <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-md"
              >
                <div className="mb-2 h-4 rounded bg-white/20" />
                <div className="h-8 rounded bg-white/20" />
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
            <div className="mb-4 h-4 w-1/3 rounded bg-white/20" />
            {[...Array(5)].map((_, i) => (
              <div key={i} className="mb-2 h-12 rounded bg-white/20" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={<FiUsers className="h-7 w-7" />}
        title="CRM"
        subtitle="Manage student contact information and reach out directly"
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className={`inline-flex items-center rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                showFilters
                  ? 'bg-[#FFCA40] text-[#001D58]'
                  : 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <FiFilter className="mr-2 h-4 w-4" />
              Filters
            </button>
            <button
              type="button"
              onClick={() => void fetchUsers()}
              disabled={loading}
              className="inline-flex items-center rounded-lg bg-[#FFCA40] px-4 py-2 text-sm font-medium text-[#001D58] transition-colors hover:bg-[#ffda63] disabled:opacity-50"
            >
              <FiRefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </>
        }
      />

      {stats && (
        <CrmStatsCards
          stats={stats}
          totalWithEmail={totalWithEmail}
          totalWithPhone={totalWithPhone}
        />
      )}

      {showFilters && (
        <CrmFilterPanel
          searchTerm={searchTerm}
          activeOnly={activeOnly}
          onSearchTermChange={setSearchTerm}
          onActiveOnlyChange={setActiveOnly}
        />
      )}

      <CrmContactsTable
        users={users}
        loading={loading}
        currentPage={currentPage}
        totalCount={totalCount}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
