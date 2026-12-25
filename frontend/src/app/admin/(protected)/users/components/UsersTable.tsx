'use client';

import { useMemo } from 'react';
import type { ScreeningProfile } from '@/types/admin/screening';
import type { User } from '@/types/admin/users';
import { ITEMS_PER_PAGE } from '../types';
import { UserTableRow } from './UserTableRow';

interface UsersTableProps {
  users: User[];
  screeningProfilesMap: Record<number, ScreeningProfile>;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onSelectUser: (userId: number) => void;
  onToggleStatus: (userId: number, currentStatus: boolean) => void;
  onUpdateRole: (userId: number, newRole: string) => void;
  onResetPassword: (userId: number) => void;
  onDeleteUser: (userId: number, permanent: boolean) => void;
}

export function UsersTable({
  users,
  screeningProfilesMap,
  currentPage,
  totalPages,
  totalCount,
  onPageChange,
  onSelectUser,
  onToggleStatus,
  onUpdateRole,
  onResetPassword,
  onDeleteUser,
}: UsersTableProps) {
  const visiblePageNumbers = useMemo(() => {
    const pages: number[] = [];
    for (let i = 0; i < Math.min(5, totalPages); i += 1) {
      const page = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
      if (page > 0) pages.push(page);
    }
    return pages;
  }, [currentPage, totalPages]);

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-white/20">
          <thead className="bg-white/5">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                User Profile
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                Access &amp; Role
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                Screening Risk
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                Engagement
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">
                CRM Output
              </th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-white/70 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-transparent divide-y divide-white/10">
            {users.map((user) => (
              <UserTableRow
                key={user.id}
                user={user}
                screeningProfile={screeningProfilesMap[user.id]}
                onSelectUser={onSelectUser}
                onToggleStatus={onToggleStatus}
                onUpdateRole={onUpdateRole}
                onResetPassword={onResetPassword}
                onDeleteUser={onDeleteUser}
              />
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="bg-white/5 px-4 py-3 border-t border-white/20 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="text-sm text-white/50">
            Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to{' '}
            {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} of {totalCount}{' '}
            users
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 bg-white/10 hover:bg-white/20 text-white text-sm rounded-md transition-colors disabled:opacity-50"
            >
              Previous
            </button>
            {visiblePageNumbers.map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => onPageChange(page)}
                className={`px-3 py-1 rounded-md text-sm transition-colors ${
                  page === currentPage
                    ? 'bg-[#FFCA40] text-[#001D58] font-bold'
                    : 'bg-white/5 text-white hover:bg-white/10'
                }`}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 bg-white/10 hover:bg-white/20 text-white text-sm rounded-md transition-colors disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
