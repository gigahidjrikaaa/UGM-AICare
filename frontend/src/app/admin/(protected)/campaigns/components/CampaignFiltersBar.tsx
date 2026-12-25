'use client';

import {
  FunnelIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';
import type { CampaignFilters } from '@/types/admin/campaigns';
import {
  CAMPAIGN_STATUS_LABELS,
  TARGET_AUDIENCE_LABELS,
} from '@/types/admin/campaigns';

interface CampaignFiltersBarProps {
  searchQuery: string;
  filters: CampaignFilters;
  onSearchQueryChange: (value: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  onFilterChange: (key: keyof CampaignFilters, value: string) => void;
}

export function CampaignFiltersBar({
  searchQuery,
  filters,
  onSearchQueryChange,
  onSearchSubmit,
  onFilterChange,
}: CampaignFiltersBarProps) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-2 backdrop-blur-md">
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <form onSubmit={onSearchSubmit} className="relative flex-1">
          <MagnifyingGlassIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Search campaigns by name or description..."
            className="w-full rounded-xl bg-transparent py-3 pl-11 pr-4 text-sm text-white placeholder-white/40 transition-colors focus:bg-white/5 focus:outline-none focus:ring-0"
          />
        </form>
        <div className="hidden h-8 w-px bg-white/10 md:block" />
        <div className="flex flex-1 items-center gap-2 sm:flex-none">
          <div className="flex items-center gap-2 pl-3 text-sm text-white/60">
            <FunnelIcon className="h-4 w-4" />
            <span>Filters:</span>
          </div>
          <select
            value={filters.status || ''}
            onChange={(e) => onFilterChange('status', e.target.value)}
            className="cursor-pointer appearance-none rounded-lg border border-transparent bg-white/5 px-4 py-2 text-sm text-white hover:border-white/10 focus:border-[#FFCA40]/50 focus:outline-none focus:ring-1 focus:ring-[#FFCA40]/50"
          >
            <option value="" className="bg-[#00153a]">
              All Status
            </option>
            {Object.entries(CAMPAIGN_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value} className="bg-[#00153a]">
                {label}
              </option>
            ))}
          </select>
          <select
            value={filters.target_audience || ''}
            onChange={(e) => onFilterChange('target_audience', e.target.value)}
            className="cursor-pointer appearance-none rounded-lg border border-transparent bg-white/5 px-4 py-2 text-sm text-white hover:border-white/10 focus:border-[#FFCA40]/50 focus:outline-none focus:ring-1 focus:ring-[#FFCA40]/50"
          >
            <option value="" className="bg-[#00153a]">
              All Audiences
            </option>
            {Object.entries(TARGET_AUDIENCE_LABELS).map(([value, label]) => (
              <option key={value} value={value} className="bg-[#00153a]">
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
