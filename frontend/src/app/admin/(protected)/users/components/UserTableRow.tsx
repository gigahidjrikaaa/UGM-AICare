'use client';

import { memo, useCallback } from 'react';
import { AlertTriangle, Mail, Phone } from 'lucide-react';
import UserAvatar from '@/components/ui/profile/UserAvatar';
import { RISK_CONFIG, type ScreeningProfile } from '@/types/admin/screening';
import type { User } from '@/types/admin/users';
import {
  formatWhatsAppLink,
  getSentimentColor,
  type UserRowAction,
} from '../types';

interface UserTableRowProps {
  user: User;
  screeningProfile?: ScreeningProfile;
  onSelectUser: (userId: number) => void;
  onToggleStatus: (userId: number, currentStatus: boolean) => void;
  onUpdateRole: (userId: number, newRole: string) => void;
  onResetPassword: (userId: number) => void;
  onDeleteUser: (userId: number, permanent: boolean) => void;
}

export const UserTableRow = memo(function UserTableRow({
  user,
  screeningProfile,
  onSelectUser,
  onToggleStatus,
  onUpdateRole,
  onResetPassword,
  onDeleteUser,
}: UserTableRowProps) {
  const riskConfig = screeningProfile
    ? RISK_CONFIG[screeningProfile.overall_risk]
    : null;

  const handleRowClick = useCallback(() => {
    onSelectUser(user.id);
  }, [onSelectUser, user.id]);

  const stopPropagation = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
  }, []);

  const handleActionChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const action = e.target.value as UserRowAction;
      e.target.value = '';

      switch (action) {
        case 'toggle-status':
          onToggleStatus(user.id, user.is_active ?? true);
          break;
        case 'make-admin':
          onUpdateRole(user.id, 'admin');
          break;
        case 'make-counselor':
          onUpdateRole(user.id, 'counselor');
          break;
        case 'make-peer-supporter':
          onUpdateRole(user.id, 'peer_supporter');
          break;
        case 'make-user':
          onUpdateRole(user.id, 'user');
          break;
        case 'reset-password':
          onResetPassword(user.id);
          break;
        case 'delete-permanent':
          onDeleteUser(user.id, true);
          break;
      }
    },
    [onDeleteUser, onResetPassword, onToggleStatus, onUpdateRole, user.id, user.is_active],
  );

  return (
    <tr
      className="hover:bg-white/5 transition-colors cursor-pointer"
      onClick={handleRowClick}
    >
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center">
          <div className="relative h-10 w-10 text-white rounded-full border border-white/20 bg-white/10 shrink-0 overflow-hidden">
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

      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex flex-col gap-1.5 items-start">
          <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-white/10 text-white/70 border border-white/20 uppercase">
            {user.role}
          </span>
          <span
            className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full border ${
              user.is_active
                ? 'bg-green-500/10 text-green-400 border-green-500/30'
                : 'bg-red-500/10 text-red-400 border-red-500/30'
            }`}
          >
            {user.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>
      </td>

      <td className="px-6 py-4 whitespace-nowrap">
        {screeningProfile ? (
          <div className="flex flex-col items-start gap-1">
            <span
              className={`inline-flex px-2 py-1 text-xs font-bold rounded-full border ${riskConfig?.bgColor} ${riskConfig?.color} ${riskConfig?.borderColor}`}
            >
              {screeningProfile.requires_attention && (
                <AlertTriangle className="w-3 h-3 mr-1" />
              )}
              {riskConfig?.label}
            </span>
            <span className="text-[10px] text-white/40 font-mono">
              Traj:{' '}
              <span
                className={
                  screeningProfile.risk_trajectory === 'improving'
                    ? 'text-green-400'
                    : screeningProfile.risk_trajectory === 'declining'
                      ? 'text-red-400'
                      : 'text-blue-400 uppercase'
                }
              >
                {screeningProfile.risk_trajectory}
              </span>
            </span>
          </div>
        ) : (
          <span className="text-xs text-white/30 italic">No Data</span>
        )}
      </td>

      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex flex-col gap-1">
          <div className="inline-flex items-center justify-center px-2 py-0.5 text-[10px] font-bold uppercase rounded border border-white/10 bg-white/5 tooltip relative group">
            {user.current_streak} Day Streak
          </div>
          <div
            className={`inline-flex px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${getSentimentColor(user.sentiment_score)}`}
          >
            Sentiment {(user.sentiment_score * 100).toFixed(0)}%
          </div>
        </div>
      </td>

      <td className="px-6 py-4 whitespace-nowrap" onClick={stopPropagation}>
        <div className="flex gap-2.5">
          {user.phone ? (
            <a
              href={formatWhatsAppLink(user.phone, user.name || 'User')}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 bg-[#25D366]/20 text-[#25D366] rounded-md hover:bg-[#25D366]/30 transition-colors border border-[#25D366]/30"
            >
              <Phone className="w-4 h-4" />
            </a>
          ) : (
            <div className="p-1.5 bg-white/5 text-white/20 rounded-md border border-white/10">
              <Phone className="w-4 h-4" />
            </div>
          )}
          <a
            href={`mailto:${user.email}`}
            className="p-1.5 bg-blue-500/10 text-blue-400 rounded-md hover:bg-blue-500/20 transition-colors border border-blue-500/20"
          >
            <Mail className="w-4 h-4" />
          </a>
        </div>
      </td>

      <td
        className="px-6 py-4 whitespace-nowrap text-right"
        onClick={stopPropagation}
      >
        <select
          onChange={handleActionChange}
          defaultValue=""
          aria-label={`Actions for user ${user.name || user.id}`}
          className="bg-black/40 text-white text-xs border border-white/20 rounded pl-2 pr-6 py-1.5 hover:bg-black/60 focus:outline-none focus:border-[#FFCA40] cursor-pointer"
        >
          <option value="">Actions...</option>
          <option value="toggle-status">
            {user.is_active ? 'Deactivate' : 'Activate'}
          </option>
          <option value="make-admin">Make Admin</option>
          <option value="make-counselor">Make Counselor</option>
          <option value="make-peer-supporter">Make Peer Supporter</option>
          <option value="make-user">Make User</option>
          <option value="reset-password">Reset Password</option>
          <option value="delete-permanent">Delete Permanently</option>
        </select>
      </td>
    </tr>
  );
});
