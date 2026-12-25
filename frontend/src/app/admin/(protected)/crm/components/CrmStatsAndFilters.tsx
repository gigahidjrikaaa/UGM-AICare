'use client';

import { FiMail, FiPhone, FiSearch, FiUsers } from 'react-icons/fi';
import type { CrmUserStats } from './crmTypes';

interface CrmStatsCardsProps {
  stats: CrmUserStats;
  totalWithEmail: number;
  totalWithPhone: number;
}

export function CrmStatsCards({
  stats,
  totalWithEmail,
  totalWithPhone,
}: CrmStatsCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-white/50">Total Contacts</p>
            <p className="text-2xl font-bold text-white">
              {stats.total_users.toLocaleString()}
            </p>
          </div>
          <div className="rounded-lg bg-[#FFCA40]/20 p-3">
            <FiUsers className="h-6 w-6 text-[#FFCA40]" />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-white/50">Active (30d)</p>
            <p className="text-2xl font-bold text-white">
              {stats.active_users_30d.toLocaleString()}
            </p>
          </div>
          <div className="rounded-lg bg-green-500/20 p-3">
            <FiUsers className="h-6 w-6 text-green-400" />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-white/50">With Email</p>
            <p className="text-2xl font-bold text-white">
              {totalWithEmail > 0 ? `${totalWithEmail}+` : '0'}
            </p>
          </div>
          <div className="rounded-lg bg-blue-500/20 p-3">
            <FiMail className="h-6 w-6 text-blue-400" />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-white/50">With Phone</p>
            <p className="text-2xl font-bold text-white">
              {totalWithPhone > 0 ? `${totalWithPhone}+` : '0'}
            </p>
          </div>
          <div className="rounded-lg bg-purple-500/20 p-3">
            <FiPhone className="h-6 w-6 text-purple-400" />
          </div>
        </div>
      </div>
    </div>
  );
}

interface CrmFilterPanelProps {
  searchTerm: string;
  activeOnly: boolean;
  onSearchTermChange: (value: string) => void;
  onActiveOnlyChange: (checked: boolean) => void;
}

export function CrmFilterPanel({
  searchTerm,
  activeOnly,
  onSearchTermChange,
  onActiveOnlyChange,
}: CrmFilterPanelProps) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-white/70">
            Search Contacts
          </label>
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
            <input
              type="text"
              placeholder="Search by name, email, or phone..."
              value={searchTerm}
              onChange={(e) => onSearchTermChange(e.target.value)}
              className="w-full rounded-lg border border-white/20 bg-white/10 py-2 pl-10 pr-4 text-white placeholder-gray-400 transition-colors focus:border-[#FFCA40] focus:ring-2 focus:ring-[#FFCA40]"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-white/70">
            Filter
          </label>
          <div className="flex h-10 items-center">
            <input
              type="checkbox"
              id="activeOnly"
              checked={activeOnly}
              onChange={(e) => onActiveOnlyChange(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-white/10 text-[#FFCA40] focus:ring-[#FFCA40]"
            />
            <label htmlFor="activeOnly" className="ml-2 text-sm text-white/70">
              Active users only
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
