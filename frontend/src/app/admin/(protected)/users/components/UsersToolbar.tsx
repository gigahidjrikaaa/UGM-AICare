'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Filter, Search } from 'lucide-react';

interface UsersToolbarProps {
  searchQuery: string;
  roleFilter: string;
  activeOnly: boolean;
  showFilters: boolean;
  onSearchQueryChange: (value: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  onToggleFilters: () => void;
  onRoleFilterChange: (value: string) => void;
  onActiveOnlyChange: (value: boolean) => void;
}

export function UsersToolbar({
  searchQuery,
  roleFilter,
  activeOnly,
  showFilters,
  onSearchQueryChange,
  onSearchSubmit,
  onToggleFilters,
  onRoleFilterChange,
  onActiveOnlyChange,
}: UsersToolbarProps) {
  const hasActiveFilters = Boolean(roleFilter || activeOnly);

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white/5 p-4 rounded-xl border border-white/10">
        <form onSubmit={onSearchSubmit} className="flex-1 w-full relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-white/50" />
          <input
            type="text"
            placeholder="Search by name, email, or ID..."
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            className="w-full bg-black/20 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FFCA40] focus:border-transparent transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
          />
        </form>
        <div className="flex gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={onToggleFilters}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
              showFilters || hasActiveFilters
                ? 'bg-[#FFCA40]/20 border-[#FFCA40]/50 text-[#FFCA40]'
                : 'bg-black/20 border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Filter className="h-4 w-4" /> Filters
            {hasActiveFilters && (
              <span className="w-2 h-2 rounded-full bg-[#FFCA40] ml-1" />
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
            <div className="p-4 bg-white/5 border border-white/10 rounded-xl flex gap-6 items-center flex-wrap">
              <div>
                <label className="block text-xs font-medium text-white/50 mb-1">
                  Role
                </label>
                <select
                  value={roleFilter}
                  onChange={(e) => onRoleFilterChange(e.target.value)}
                  className="bg-black/20 border border-white/10 rounded-md text-sm text-white px-3 py-1.5 focus:ring-[#FFCA40]"
                >
                  <option value="">All Roles</option>
                  <option value="user">User</option>
                  <option value="counselor">Counselor</option>
                  <option value="peer_supporter">Peer Supporter</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex items-center mt-5">
                <input
                  type="checkbox"
                  id="activeOnly"
                  checked={activeOnly}
                  onChange={(e) => onActiveOnlyChange(e.target.checked)}
                  className="h-4 w-4 text-[#FFCA40] focus:ring-[#FFCA40] bg-white/10 border-white/20 rounded"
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
