'use client';

import { memo } from 'react';
import { AlertTriangle, Mail, Phone } from 'lucide-react';
import UserAvatar from '@/components/ui/profile/UserAvatar';
import { RISK_CONFIG, type ScreeningProfile } from '@/types/admin/screening';
import type { User } from '@/types/admin/users';

function getSentimentColor(score: number): string {
  if (score >= 0.7) return 'text-green-400 bg-green-500/10 border-green-500/20';
  if (score >= 0.3) return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
  if (score > -0.3) return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
  if (score > -0.7) return 'text-orange-400 bg-orange-500/10 border-orange-500/20';
  return 'text-red-400 bg-red-500/10 border-red-500/20';
}

function formatWhatsAppLink(phone: string | undefined | null, name: string): string {
  if (!phone) return '#';
  const cleanPhone = phone.replace(/\D/g, '');
  const finalPhone = cleanPhone.startsWith('08')
    ? `62${cleanPhone.substring(1)}`
    : cleanPhone;
  const message = encodeURIComponent(
    `Hello ${name || ''}, this is the Admin from UGM-AICare.`,
  );
  return `https://wa.me/${finalPhone}?text=${message}`;
}

const PatientRow = memo(function PatientRow({
  user,
  screeningProfile,
  onSelectUser,
}: {
  user: User;
  screeningProfile?: ScreeningProfile;
  onSelectUser: (userId: number) => void;
}) {
  const riskConfig = screeningProfile
    ? RISK_CONFIG[screeningProfile.overall_risk]
    : null;

  return (
    <tr
      className="cursor-pointer transition-colors hover:bg-white/5"
      onClick={() => onSelectUser(user.id)}
    >
      <td className="whitespace-nowrap px-6 py-4">
        <div className="flex items-center">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-white/20 bg-white/10 text-white">
            <UserAvatar
              src={user.avatar_url}
              name={user.name}
              email={user.email}
              initialsClassName="text-sm"
            />
          </div>
          <div className="ml-4">
            <div className="text-sm font-bold text-white">
              {user.name || `User ${user.id}`}
            </div>
            <div className="text-xs text-white/50">
              {user.email || 'No email provided'}
            </div>
          </div>
        </div>
      </td>

      <td className="whitespace-nowrap px-6 py-4">
        <div className="flex flex-col items-start gap-1.5">
          <span className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-xs font-bold uppercase text-white/70">
            {user.role}
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
              user.is_active
                ? 'border-green-500/30 bg-green-500/10 text-green-400'
                : 'border-red-500/30 bg-red-500/10 text-red-400'
            }`}
          >
            {user.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>
      </td>

      <td className="whitespace-nowrap px-6 py-4">
        {screeningProfile ? (
          <div className="flex flex-col items-start gap-1">
            <span
              className={`inline-flex rounded-full border px-2 py-1 text-xs font-bold ${riskConfig?.bgColor} ${riskConfig?.color} ${riskConfig?.borderColor}`}
            >
              {screeningProfile.requires_attention && (
                <AlertTriangle className="mr-1 h-3 w-3" />
              )}
              {riskConfig?.label}
            </span>
            <span className="font-mono text-[10px] text-white/40">
              Traj:{' '}
              <span
                className={
                  screeningProfile.risk_trajectory === 'improving'
                    ? 'text-green-400'
                    : screeningProfile.risk_trajectory === 'declining'
                    ? 'text-red-400'
                    : 'uppercase text-blue-400'
                }
              >
                {screeningProfile.risk_trajectory}
              </span>
            </span>
          </div>
        ) : (
          <span className="text-xs italic text-white/30">No Data</span>
        )}
      </td>

      <td className="whitespace-nowrap px-6 py-4">
        <div className="flex flex-col gap-2">
          <div className="flex w-32 items-center justify-between">
            <div className="inline-flex items-center justify-center rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase">
              {user.current_streak} Day Streak
            </div>
            <div
              className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${getSentimentColor(
                user.sentiment_score,
              )}`}
            >
              S: {(user.sentiment_score * 100).toFixed(0)}%
            </div>
          </div>
        </div>
      </td>

      <td
        className="whitespace-nowrap px-6 py-4 text-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end gap-2.5">
          {user.phone ? (
            <a
              href={formatWhatsAppLink(user.phone, user.name || 'User')}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-[#25D366]/30 bg-[#25D366]/20 p-1.5 text-[#25D366] transition-colors hover:bg-[#25D366]/30"
            >
              <Phone className="h-4 w-4" />
            </a>
          ) : (
            <div className="rounded-md border border-white/10 bg-white/5 p-1.5 text-white/20">
              <Phone className="h-4 w-4" />
            </div>
          )}
          <a
            href={`mailto:${user.email}`}
            className="rounded-md border border-blue-500/20 bg-blue-500/10 p-1.5 text-blue-400 transition-colors hover:bg-blue-500/20"
          >
            <Mail className="h-4 w-4" />
          </a>
        </div>
      </td>
    </tr>
  );
});

interface PatientsTableProps {
  users: User[];
  screeningProfilesMap: Record<number, ScreeningProfile>;
  currentPage: number;
  itemsPerPage: number;
  totalCount: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onSelectUser: (userId: number) => void;
}

export function PatientsTable({
  users,
  screeningProfilesMap,
  currentPage,
  itemsPerPage,
  totalCount,
  totalPages,
  onPageChange,
  onSelectUser,
}: PatientsTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-white/20">
          <thead className="bg-white/5">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-white/70">
                User Profile
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-white/70">
                Access & Role
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-white/70">
                Screening Risk
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-white/70">
                Engagement
              </th>
              <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-white/70">
                CRM Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10 bg-transparent">
            {users.map((user) => (
              <PatientRow
                key={user.id}
                user={user}
                screeningProfile={screeningProfilesMap[user.id]}
                onSelectUser={onSelectUser}
              />
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/20 bg-white/5 px-4 py-3 sm:flex-row">
          <div className="text-sm text-white/50">
            Showing {(currentPage - 1) * itemsPerPage + 1} to{' '}
            {Math.min(currentPage * itemsPerPage, totalCount)} of {totalCount} users
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="rounded-md bg-white/10 px-3 py-1 text-sm text-white transition-colors hover:bg-white/20 disabled:opacity-50"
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
                  className={`rounded-md px-3 py-1 text-sm transition-colors ${
                    page === currentPage
                      ? 'bg-[#FFCA40] font-bold text-[#001D58]'
                      : 'bg-white/5 text-white hover:bg-white/10'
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
              className="rounded-md bg-white/10 px-3 py-1 text-sm text-white transition-colors hover:bg-white/20 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
