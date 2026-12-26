'use client';

import { Download, RefreshCw } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import UserProfileDrawer from '@/components/admin/UserProfileDrawer';
import { UsersStatsGrid } from './components/UsersStatsGrid';
import { UsersToolbar } from './components/UsersToolbar';
import { UsersTable } from './components/UsersTable';
import { useUserManagement } from './hooks/useUserManagement';

export default function UserManagementPage() {
  const { t } = useI18n();
  const {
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
  } = useUserManagement();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            {t('admin.users.title')}
          </h1>
          <p className="text-white/50 mt-1">
            {t('admin.users.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void fetchUsers()}
            className="p-2 bg-white/5 border border-white/10 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            title={t('admin.users.refresh')}
          >
            <RefreshCw
              className={`h-5 w-5 ${loading ? 'animate-spin text-[#FFCA40]' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <Download className="h-4 w-4" /> {t('admin.users.export_csv')}
          </button>
        </div>
      </div>

      <UsersStatsGrid stats={stats} screeningDashboard={screeningDashboard} />

      <UsersToolbar
        searchQuery={searchQuery}
        roleFilter={roleFilter}
        activeOnly={activeOnly}
        showFilters={showFilters}
        onSearchQueryChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        onToggleFilters={handleToggleFilters}
        onRoleFilterChange={setRoleFilter}
        onActiveOnlyChange={setActiveOnly}
      />

      <UsersTable
        users={users}
        screeningProfilesMap={screeningProfilesMap}
        currentPage={currentPage}
        totalPages={totalPages}
        totalCount={totalCount}
        onPageChange={setCurrentPage}
        onSelectUser={handleSelectUser}
        onToggleStatus={requestToggleUserStatus}
        onUpdateRole={requestUpdateUserRole}
        onResetPassword={requestResetUserPassword}
        onDeleteUser={requestDeleteUser}
      />

      <UserProfileDrawer
        isOpen={isDrawerOpen}
        onClose={handleCloseDrawer}
        user={selectedUser}
        screeningProfile={
          selectedUser ? screeningProfilesMap[selectedUser.id] : null
        }
        isLoading={drawerLoading}
      />

      <ConfirmDialog
        isOpen={confirmDialog !== null}
        title={confirmDialog?.title ?? ''}
        message={confirmDialog?.message ?? ''}
        confirmLabel={confirmDialog?.confirmLabel ?? 'Confirm'}
        variant={confirmDialog?.variant ?? 'danger'}
        onConfirm={() => {
          if (confirmDialog) void confirmDialog.onConfirm();
        }}
        onCancel={handleCloseConfirmDialog}
      />
    </div>
  );
}
