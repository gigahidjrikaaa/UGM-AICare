'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Filter, Search } from 'lucide-react';

interface PatientFilterBarProps {
  searchQuery: string;
  roleFilter: string;
  activeOnly: boolean;
  showFilters: boolean;
  onSearchQueryChange: (value: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  onToggleShowFilters: () => void;
  onRoleFilterChange: (value: string) => void;
  onActiveOnlyChange: (checked: boolean) => void;
}

export function PatientFilterBar({
  searchQuery,
  roleFilter,
  activeOnly,
  showFilters,
  onSearchQueryChange,
  onSearchSubmit,
  onToggleShowFilters,
  onRoleFilterChange,
  onActiveOnlyChange,
}: PatientFilterBarProps) {
  return (
    <>
      <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/5 p-4 sm:flex-row">
        <form onSubmit={onSearchSubmit} className="relative w-full flex-1">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-white/50" />
          <input
            type="text"
            placeholder="Search by name, email, or ID..."
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-black/20 py-2 pl-10 pr-4 text-white placeholder-gray-500 transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#FFCA40]"
          />
        </form>
        <div className="flex w-full gap-2 sm:w-auto">
          <button
            type="button"
            onClick={onToggleShowFilters}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-4 py-2 transition-colors sm:flex-none ${
              showFilters || roleFilter || activeOnly
                ? 'border-[#FFCA40]/50 bg-[#FFCA40]/20 text-[#FFCA40]'
                : 'border-white/10 bg-black/20 text-white/70 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Filter className="h-4 w-4" /> Filters
            {(roleFilter || activeOnly) && (
              <span className="ml-1 h-2 w-2 rounded-full bg-[#FFCA40]" />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center gap-6 rounded-xl border border-white/10 bg-white/5 p-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-white/50">
                  Role
                </label>
                <select
                  value={roleFilter}
                  onChange={(e) => onRoleFilterChange(e.target.value)}
                  className="rounded-md border border-white/10 bg-black/20 px-3 py-1.5 text-sm text-white focus:ring-[#FFCA40]"
                >
                  <option value="">All Roles</option>
                  <option value="user">User</option>
                  <option value="counselor">Counselor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="mt-5 flex items-center">
                <input
                  type="checkbox"
                  id="activeOnly"
                  checked={activeOnly}
                  onChange={(e) => onActiveOnlyChange(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-white/10 text-[#FFCA40] focus:ring-[#FFCA40]"
                />
                <label htmlFor="activeOnly" className="ml-2 text-sm text-white/70">
                  Active in the last 30 days
                </label>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
