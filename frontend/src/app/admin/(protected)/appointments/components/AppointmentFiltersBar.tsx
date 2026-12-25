'use client';

import { FiFilter, FiSearch, FiX } from 'react-icons/fi';
import {
  AdminInput,
  AdminSelect,
  AdminSelectOption,
  FilterChip,
} from '@/components/ui/admin/kit';
import type { QuickFilter } from '../types';

interface AppointmentFiltersBarProps {
  searchTerm: string;
  statusFilter: string;
  typeFilter: string;
  dateFrom: string;
  dateTo: string;
  quickFilter: QuickFilter;
  appointmentTypes: string[];
  filteredCount: number;
  totalCount: number;
  onSearchTermChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onTypeFilterChange: (value: string) => void;
  onDateFromChange: (value: string) => void;
  onDateToChange: (value: string) => void;
  onQuickFilterChange: (value: QuickFilter) => void;
  onClearFilters: () => void;
}

const QUICK_FILTER_OPTIONS: Array<{ key: QuickFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'today', label: 'Today' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
];

export function AppointmentFiltersBar({
  searchTerm,
  statusFilter,
  typeFilter,
  dateFrom,
  dateTo,
  quickFilter,
  appointmentTypes,
  filteredCount,
  totalCount,
  onSearchTermChange,
  onStatusFilterChange,
  onTypeFilterChange,
  onDateFromChange,
  onDateToChange,
  onQuickFilterChange,
  onClearFilters,
}: AppointmentFiltersBarProps) {
  const hasFilters = Boolean(
    searchTerm ||
      statusFilter ||
      typeFilter ||
      dateFrom ||
      dateTo ||
      quickFilter !== 'all',
  );

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-white">
          <FiFilter className="h-5 w-5" />
          <h2 className="font-semibold">Filters</h2>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="text-sm text-white/60 hover:text-white transition-colors flex items-center gap-1"
          >
            <FiX className="h-4 w-4" />
            Clear all
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {QUICK_FILTER_OPTIONS.map((option) => (
          <FilterChip
            key={option.key}
            active={quickFilter === option.key}
            onClick={() => onQuickFilterChange(option.key)}
          >
            {option.label}
          </FilterChip>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40" />
          <AdminInput
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchTermChange(e.target.value)}
            placeholder="Search..."
            className="pl-10 py-2"
          />
        </div>

        <AdminSelect
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          aria-label="Filter by status"
          className="py-2"
        >
          <AdminSelectOption value="">All Statuses</AdminSelectOption>
          <AdminSelectOption value="scheduled">Scheduled</AdminSelectOption>
          <AdminSelectOption value="completed">Completed</AdminSelectOption>
          <AdminSelectOption value="cancelled">Cancelled</AdminSelectOption>
        </AdminSelect>

        <AdminSelect
          value={typeFilter}
          onChange={(e) => onTypeFilterChange(e.target.value)}
          aria-label="Filter by type"
          className="py-2"
        >
          <AdminSelectOption value="">All Types</AdminSelectOption>
          {appointmentTypes.map((type) => (
            <AdminSelectOption key={type} value={type}>
              {type}
            </AdminSelectOption>
          ))}
        </AdminSelect>

        <AdminInput
          type="date"
          value={dateFrom}
          onChange={(e) => onDateFromChange(e.target.value)}
          placeholder="From date"
          className="py-2"
        />

        <AdminInput
          type="date"
          value={dateTo}
          onChange={(e) => onDateToChange(e.target.value)}
          placeholder="To date"
          className="py-2"
        />
      </div>

      <div className="mt-4 text-sm text-white/60">
        Showing <span className="text-white font-medium">{filteredCount}</span> of{' '}
        <span className="text-white font-medium">{totalCount}</span> appointments
      </div>
    </div>
  );
}
