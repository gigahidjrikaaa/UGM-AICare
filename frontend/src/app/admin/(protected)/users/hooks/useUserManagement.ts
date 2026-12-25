'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { apiCall } from '@/utils/adminApi';
import { getScreeningDashboard, listScreeningProfiles } from '@/services/adminScreeningApi';
import type { ScreeningDashboard, ScreeningProfile } from '@/types/admin/screening';
import type { User, UsersResponse, UserStats } from '@/types/admin/users';
import {
  exportUsersCsv,
  ITEMS_PER_PAGE,
  type UserConfirmDialogState,
  type UserSortBy,
  type UserSortOrder,
} from '../types';

export function useUserManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [activeOnly, setActiveOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const [sortBy, setSortBy] = useState<UserSortBy>('id');
  const [sortOrder, setSortOrder] = useState<UserSortOrder>('desc');

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const selectedUserIdRef = useRef<number | null>(null);
  useEffect(() => {
    selectedUserIdRef.current = selectedUser?.id ?? null;
  }, [selectedUser]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [screeningDashboard, setScreeningDashboard] =
    useState<ScreeningDashboard | null>(null);
  const [screeningProfilesMap, setScreeningProfilesMap] = useState<
    Record<number, ScreeningProfile>
  >({});
  const [confirmDialog, setConfirmDialog] =
    useState<UserConfirmDialogState | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: currentPage.toString(),
        limit: ITEMS_PER_PAGE.toString(),
        sort_by: sortBy,
        sort_order: sortOrder,
        ...(searchQuery && { search: searchQuery }),
        ...(roleFilter && { role: roleFilter }),
        ...(activeOnly && { active_only: 'true' }),
      }).toString();

      const [usersData, sdData, spData] = await Promise.all([
        apiCall<UsersResponse>(`/api/v1/admin/users?${queryParams}`),
        getScreeningDashboard().catch(() => null),
        listScreeningProfiles({ limit: 100 }).catch(() => null),
      ]);

      setUsers(usersData.users);
      setStats(usersData.stats);
      setTotalCount(usersData.total_count);

      if (sdData) setScreeningDashboard(sdData);

      if (spData) {
        const profileMap: Record<number, ScreeningProfile> = {};
        spData.profiles.forEach((profile) => {
          profileMap[profile.user_id] = profile;
        });
        setScreeningProfilesMap(profileMap);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load user and screening data');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchQuery, roleFilter, activeOnly, sortBy, sortOrder]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const handleSearchSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (currentPage !== 1) {
        setCurrentPage(1);
        return;
      }
      void fetchUsers();
    },
    [currentPage, fetchUsers],
  );

  const handleSelectUser = useCallback(async (userId: number) => {
    setDrawerLoading(true);
    setIsDrawerOpen(true);
    try {
      const fullUserDetails = await apiCall<User>(`/api/v1/admin/users/${userId}`);
      setSelectedUser(fullUserDetails);
    } catch {
      toast.error('Failed to load user details');
    } finally {
      setDrawerLoading(false);
    }
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setIsDrawerOpen(false);
    setSelectedUser(null);
  }, []);

  const requestToggleUserStatus = useCallback(
    (userId: number, currentStatus: boolean) => {
      setConfirmDialog({
        title: currentStatus ? 'Deactivate User' : 'Activate User',
        message: `Are you sure you want to ${currentStatus ? 'deactivate' : 'activate'} this user?`,
        confirmLabel: currentStatus ? 'Deactivate' : 'Activate',
        variant: currentStatus ? 'warning' : 'info',
        onConfirm: async () => {
          try {
            await apiCall(`/api/v1/admin/users/${userId}/status`, {
              method: 'PUT',
              body: JSON.stringify({ is_active: !currentStatus }),
            });
            toast.success(
              `User ${!currentStatus ? 'activated' : 'deactivated'} successfully`,
            );
            await fetchUsers();
          } catch {
            toast.error('Failed to update user status');
          }
        },
      });
    },
    [fetchUsers],
  );

  const requestUpdateUserRole = useCallback(
    (userId: number, newRole: string) => {
      setConfirmDialog({
        title: 'Change User Role',
        message: `Are you sure you want to change this user's role to ${newRole}?`,
        confirmLabel: 'Change Role',
        variant: 'warning',
        onConfirm: async () => {
          try {
            await apiCall(`/api/v1/admin/users/${userId}/role`, {
              method: 'PUT',
              body: JSON.stringify({ role: newRole }),
            });
            toast.success(`User role updated to ${newRole}`);
            await fetchUsers();
          } catch {
            toast.error('Failed to update user role');
          }
        },
      });
    },
    [fetchUsers],
  );

  const requestDeleteUser = useCallback(
    (userId: number, permanent = false) => {
      setConfirmDialog({
        title: permanent ? 'Permanently Delete User' : 'Delete User',
        message: `Are you absolutely sure you want to ${permanent ? 'PERMANENTLY DELETE' : 'soft delete'} user ${userId}? ${permanent ? 'This cannot be undone!' : ''}`,
        confirmLabel: permanent ? 'Delete Permanently' : 'Delete',
        variant: 'danger',
        onConfirm: async () => {
          try {
            const endpoint = permanent
              ? `/api/v1/admin/users/${userId}?permanent=true`
              : `/api/v1/admin/users/${userId}`;
            await apiCall(endpoint, { method: 'DELETE' });
            toast.success(`User ${permanent ? 'permanently deleted' : 'deleted'}`);

            if (selectedUserIdRef.current === userId) {
              setIsDrawerOpen(false);
              setSelectedUser(null);
            }
            await fetchUsers();
          } catch {
            toast.error('Failed to delete user');
          }
        },
      });
    },
    [fetchUsers],
  );

  const requestResetUserPassword = useCallback((userId: number) => {
    setConfirmDialog({
      title: 'Reset User Password',
      message: `Generate a temporary password for user ${userId}? They will be forced to change it on next login.`,
      confirmLabel: 'Reset Password',
      variant: 'warning',
      onConfirm: async () => {
        try {
          const response = await apiCall<{
            temp_password?: string;
            message?: string;
          }>(`/api/v1/admin/users/${userId}/reset-password`, {
            method: 'POST',
          });
          toast.success(
            response.message || 'Password reset email sent to the user',
            { duration: 6000 },
          );
        } catch {
          toast.error('Failed to reset password');
        }
      },
    });
  }, []);

  const handleExport = useCallback(() => {
    exportUsersCsv(users);
  }, [users]);

  const handleToggleFilters = useCallback(() => {
    setShowFilters((prev) => !prev);
  }, []);

  const handleCloseConfirmDialog = useCallback(() => {
    setConfirmDialog(null);
  }, []);

  const totalPages = useMemo(
    () => Math.ceil(totalCount / ITEMS_PER_PAGE),
    [totalCount],
  );

  return {
    users,
    stats,
    totalCount,
    totalPages,
    loading,
    searchQuery,
    setSearchQuery,
    roleFilter,
    setRoleFilter,
    currentPage,
    setCurrentPage,
    activeOnly,
    setActiveOnly,
    showFilters,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    selectedUser,
    isDrawerOpen,
    drawerLoading,
    screeningDashboard,
    screeningProfilesMap,
    confirmDialog,
    fetchUsers,
    handleSearchSubmit,
    handleSelectUser,
    handleCloseDrawer,
    requestToggleUserStatus,
    requestUpdateUserRole,
    requestDeleteUser,
    requestResetUserPassword,
    handleExport,
    handleToggleFilters,
    handleCloseConfirmDialog,
  };
}
