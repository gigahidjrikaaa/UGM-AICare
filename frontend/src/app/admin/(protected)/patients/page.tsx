"use client";

import { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw, Users } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { toast } from 'react-hot-toast';
import PatientProfileDrawer from '@/components/admin/PatientProfileDrawer';
import { getDashboardTrends } from '@/services/adminDashboardApi';
import {
  getScreeningDashboard,
  listScreeningProfiles,
} from '@/services/adminScreeningApi';
import type { TrendsResponse } from '@/types/admin/dashboard';
import type { ScreeningDashboard, ScreeningProfile } from '@/types/admin/screening';
import type { User, UserStats, UsersResponse } from '@/types/admin/users';
import { apiCall } from '@/utils/adminApi';
import { PatientFilterBar } from './components/PatientFilterBar';
import { PatientsTable } from './components/PatientsTable';
import { PatientStatsCards } from './components/PatientStatsCards';

const ITEMS_PER_PAGE = 20;

export default function PatientManagementPage() {
  const { t } = useI18n();
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [activeOnly, setActiveOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [screeningDashboard, setScreeningDashboard] =
    useState<ScreeningDashboard | null>(null);
  const [screeningProfilesMap, setScreeningProfilesMap] = useState<
    Record<number, ScreeningProfile>
  >({});
  const [trends, setTrends] = useState<TrendsResponse | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: currentPage.toString(),
        limit: ITEMS_PER_PAGE.toString(),
        sort_by: 'id',
        sort_order: 'desc',
        ...(searchQuery && { search: searchQuery }),
        ...(roleFilter && { role: roleFilter }),
        ...(activeOnly && { active_only: 'true' }),
      }).toString();

      const [usersData, sdData, spData, trendsData] = await Promise.all([
        apiCall(`/api/v1/admin/users?${queryParams}`) as Promise<UsersResponse>,
        getScreeningDashboard().catch(() => null),
        listScreeningProfiles({ limit: 100 }).catch(() => null),
        getDashboardTrends(30).catch(() => null),
      ]);

      setUsers(usersData.users);
      setStats(usersData.stats);
      setTotalCount(usersData.total_count);

      if (sdData) setScreeningDashboard(sdData);
      if (trendsData) setTrends(trendsData);

      if (spData) {
        const pMap: Record<number, ScreeningProfile> = {};
        spData.profiles.forEach((p: ScreeningProfile) => {
          pMap[p.user_id] = p;
        });
        setScreeningProfilesMap(pMap);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load user and screening data');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchQuery, roleFilter, activeOnly]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const handleSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setCurrentPage(1);
      void fetchUsers();
    },
    [fetchUsers],
  );

  const handleExport = useCallback(() => {
    const csvContent = [
      [
        'ID',
        'Name',
        'Email',
        'Role',
        'Status',
        'Joined',
        'Last Active',
        'Streak',
        'Sentiment',
      ],
      ...users.map((u) => [
        u.id,
        u.name || '',
        u.email || '',
        u.role,
        u.is_active ? 'Active' : 'Inactive',
        u.created_at,
        u.last_activity_date || '',
        u.current_streak,
        u.sentiment_score,
      ]),
    ]
      .map((e) => e.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `users_export_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [users]);

  const handleSelectUser = useCallback(async (userId: number) => {
    setDrawerLoading(true);
    setIsDrawerOpen(true);
    try {
      const fullUserDetails: User = await apiCall(`/api/v1/admin/users/${userId}`);
      setSelectedUser(fullUserDetails);
    } catch {
      toast.error('Failed to load user details');
    } finally {
      setDrawerLoading(false);
    }
  }, []);

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="flex items-center text-3xl font-bold text-white">
            <Users className="mr-3 text-[#FFCA40]" />
            {t('admin.patients.title')}
          </h1>
          <p className="mt-1 text-white/50">
            {t('admin.patients.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void fetchUsers()}
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            title={t('admin.patients.refresh')}
          >
            <RefreshCw
              className={`h-5 w-5 ${loading ? 'animate-spin text-[#FFCA40]' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Download className="h-4 w-4" /> {t('admin.patients.export_csv')}
          </button>
        </div>
      </div>

      <PatientStatsCards
        stats={stats}
        screeningDashboard={screeningDashboard}
        trends={trends}
      />

      <PatientFilterBar
        searchQuery={searchQuery}
        roleFilter={roleFilter}
        activeOnly={activeOnly}
        showFilters={showFilters}
        onSearchQueryChange={setSearchQuery}
        onSearchSubmit={handleSearch}
        onToggleShowFilters={() => setShowFilters((prev) => !prev)}
        onRoleFilterChange={setRoleFilter}
        onActiveOnlyChange={setActiveOnly}
      />

      <PatientsTable
        users={users}
        screeningProfilesMap={screeningProfilesMap}
        currentPage={currentPage}
        itemsPerPage={ITEMS_PER_PAGE}
        totalCount={totalCount}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        onSelectUser={(id) => void handleSelectUser(id)}
      />

      <PatientProfileDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedUser(null);
        }}
        user={selectedUser}
        screeningProfile={
          selectedUser ? screeningProfilesMap[selectedUser.id] : null
        }
        isLoading={drawerLoading}
      />
    </div>
  );
}
