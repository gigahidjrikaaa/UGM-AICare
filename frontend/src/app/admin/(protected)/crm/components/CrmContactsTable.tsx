'use client';

import { memo } from 'react';
import { FiMail, FiMessageSquare, FiSend } from 'react-icons/fi';
import UserAvatar from '@/components/ui/profile/UserAvatar';
import { CRM_ITEMS_PER_PAGE, type CrmUser } from './crmTypes';

function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'Never';
  return new Date(dateString).toLocaleDateString();
}

function formatWhatsAppLink(phone: string): string {
  return `https://wa.me/${phone.replace(/[^0-9]/g, '')}`;
}

const CrmContactRow = memo(function CrmContactRow({ user }: { user: CrmUser }) {
  return (
    <tr className="transition-colors hover:bg-white/5">
      <td className="whitespace-nowrap px-6 py-4">
        <div className="flex items-center">
          <div className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-full border border-white/15 bg-white/5">
            <UserAvatar
              src={user.avatar_url}
              name={user.name}
              email={user.email}
              initialsClassName="text-sm"
            />
          </div>
          <div className="ml-4">
            <div className="text-sm font-medium text-white">
              {user.name || 'Unknown Name'}
            </div>
            <div className="text-sm text-white/50">{user.email || 'No email'}</div>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap px-6 py-4">
        {user.phone ? (
          <a
            href={`tel:${user.phone}`}
            className="text-sm text-white/70 transition-colors hover:text-white"
          >
            {user.phone}
          </a>
        ) : (
          <span className="text-sm text-white/40">-</span>
        )}
      </td>
      <td className="whitespace-nowrap px-6 py-4 text-center">
        <div className="flex items-center justify-center space-x-3">
          {user.phone && (
            <a
              href={formatWhatsAppLink(user.phone)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-green-500/10 p-2 text-green-500 transition-colors hover:bg-green-500/20"
              title="WhatsApp"
            >
              <FiMessageSquare className="h-4 w-4" />
            </a>
          )}

          {user.telegram_username && (
            <a
              href={`https://t.me/${user.telegram_username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-blue-500/10 p-2 text-blue-500 transition-colors hover:bg-blue-500/20"
              title="Telegram"
            >
              <FiSend className="h-4 w-4" />
            </a>
          )}

          {user.email && (
            <a
              href={`mailto:${user.email}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white/5 p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              title="Email"
            >
              <FiMail className="h-4 w-4" />
            </a>
          )}

          {!user.phone && !user.telegram_username && !user.email && (
            <span className="text-xs text-white/40">No channels</span>
          )}
        </div>
      </td>
      <td className="whitespace-nowrap px-6 py-4">
        <span
          className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
            user.role === 'admin'
              ? 'bg-red-500/20 text-red-400'
              : ['counselor', 'peer_supporter'].includes(user.role ?? '')
              ? 'bg-blue-500/20 text-blue-400'
              : 'bg-slate-500/10 text-white/50'
          }`}
        >
          {user.role === 'counselor' ? 'Counselor' : user.role || 'user'}
        </span>
      </td>
      <td className="whitespace-nowrap px-6 py-4">
        <span
          className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
            user.is_active ?? true
              ? 'bg-green-500/20 text-green-400'
              : 'bg-red-500/20 text-red-400'
          }`}
        >
          {user.is_active ?? true ? 'Active' : 'Inactive'}
        </span>
      </td>
      <td className="whitespace-nowrap px-6 py-4 text-right text-sm text-white/50">
        {formatDate(user.last_activity_date)}
      </td>
    </tr>
  );
});

interface CrmContactsTableProps {
  users: CrmUser[];
  loading: boolean;
  currentPage: number;
  totalCount: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function CrmContactsTable({
  users,
  loading,
  currentPage,
  totalCount,
  totalPages,
  onPageChange,
}: CrmContactsTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-white/5 backdrop-blur">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-white/20">
          <thead className="bg-white/5">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white/70">
                Contact
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white/70">
                Phone
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium uppercase tracking-wider text-white/70">
                Channels
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white/70">
                Role
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white/70">
                Status
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-white/70">
                Last Activity
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/20 bg-transparent">
            {users.map((user) => (
              <CrmContactRow key={user.id} user={user} />
            ))}

            {users.length === 0 && !loading && (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-white/50">
                  No contacts found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-white/20 bg-white/5 px-4 py-3 sm:px-6">
          <div className="flex flex-1 justify-between sm:hidden">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="relative inline-flex items-center rounded-md border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/20 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="relative ml-3 inline-flex items-center rounded-md border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/20 disabled:opacity-50"
            >
              Next
            </button>
          </div>
          <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-white/70">
                Showing{' '}
                <span className="font-medium text-white">
                  {(currentPage - 1) * CRM_ITEMS_PER_PAGE + 1}
                </span>{' '}
                to{' '}
                <span className="font-medium text-white">
                  {Math.min(currentPage * CRM_ITEMS_PER_PAGE, totalCount)}
                </span>{' '}
                of <span className="font-medium text-white">{totalCount}</span>{' '}
                contacts
              </p>
            </div>
            <div>
              <nav
                className="relative z-0 inline-flex -space-x-px rounded-md shadow-sm"
                aria-label="Pagination"
              >
                <button
                  type="button"
                  onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center rounded-l-md border border-white/20 bg-white/10 px-2 py-2 text-sm font-medium text-white/70 hover:bg-white/20 disabled:opacity-50"
                >
                  Previous
                </button>

                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const page =
                    Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
                  if (page <= 0) return null;
                  return (
                    <button
                      key={page}
                      type="button"
                      onClick={() => onPageChange(page)}
                      className={`relative inline-flex items-center border px-4 py-2 text-sm font-medium ${
                        page === currentPage
                          ? 'z-10 border-[#FFCA40] bg-[#FFCA40]/20 text-[#FFCA40]'
                          : 'border-white/20 bg-white/10 text-white/70 hover:bg-white/20'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="relative inline-flex items-center rounded-r-md border border-white/20 bg-white/10 px-2 py-2 text-sm font-medium text-white/70 hover:bg-white/20 disabled:opacity-50"
                >
                  Next
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
