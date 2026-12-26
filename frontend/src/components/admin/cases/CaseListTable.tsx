/**
 * CaseListTable Component
 * Displays paginated, filterable, sortable list of cases with SLA indicators
 * Enhanced with glassmorphism design
 */

'use client';

import { useCallback } from 'react';
import type { CaseFilters, CaseListItem } from '@/types/admin/cases';
import { CaseFiltersBar } from './table/CaseFiltersBar';
import { CaseTableRow, SortIcon } from './table/CaseTableRow';

export interface CaseListTableProps {
  cases: CaseListItem[];
  total: number;
  page: number;
  pageSize: number;
  hasNext: boolean;
  hasPrev: boolean;
  filters: CaseFilters;
  onFilterChange: (filters: CaseFilters) => void;
  onCaseClick: (caseId: string) => void;
  loading?: boolean;
}

export default function CaseListTable({
  cases,
  total,
  page,
  pageSize,
  hasNext,
  hasPrev,
  filters,
  onFilterChange,
  onCaseClick,
  loading = false,
}: CaseListTableProps) {
  const handlePageChange = useCallback(
    (newPage: number) => {
      onFilterChange({ ...filters, page: newPage });
    },
    [filters, onFilterChange],
  );

  const handleSortChange = useCallback(
    (sortBy: CaseFilters['sort_by']) => {
      const newOrder = filters.sort_by === sortBy && filters.sort_order === 'asc' ? 'desc' : 'asc';
      onFilterChange({ ...filters, sort_by: sortBy, sort_order: newOrder });
    },
    [filters, onFilterChange],
  );

  return (
    <div className="space-y-4">
      <CaseFiltersBar filters={filters} onFilterChange={onFilterChange} />

      <div className="overflow-hidden rounded-lg border border-white/10 bg-white/5 backdrop-blur-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10">
            <thead className="bg-black/20">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/80">
                  SLA
                </th>
                <th
                  className="cursor-pointer px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/80 transition-colors hover:bg-white/5"
                  onClick={() => handleSortChange('severity')}
                >
                  Severity
                  <SortIcon
                    active={filters.sort_by === 'severity'}
                    order={filters.sort_order || 'desc'}
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/80">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/80">
                  User Hash
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/80">
                  Summary
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/80">
                  Assigned To
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/80">
                  Risk Score
                </th>
                <th
                  className="cursor-pointer px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/80 transition-colors hover:bg-white/5"
                  onClick={() => handleSortChange('created_at')}
                >
                  Created
                  <SortIcon
                    active={filters.sort_by === 'created_at'}
                    order={filters.sort_order || 'desc'}
                  />
                </th>
                <th
                  className="cursor-pointer px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/80 transition-colors hover:bg-white/5"
                  onClick={() => handleSortChange('updated_at')}
                >
                  Updated
                  <SortIcon
                    active={filters.sort_by === 'updated_at'}
                    order={filters.sort_order || 'desc'}
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/80">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-white/60">
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#FFCA40]" />
                      <p>Loading cases...</p>
                    </div>
                  </td>
                </tr>
              ) : cases.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-white/60">
                    <p className="text-lg">No cases found</p>
                    <p className="mt-2 text-sm text-white/40">Try adjusting your filters</p>
                  </td>
                </tr>
              ) : (
                cases.map((caseItem) => (
                  <CaseTableRow key={caseItem.id} caseItem={caseItem} onCaseClick={onCaseClick} />
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 bg-black/20 px-6 py-4">
          <div className="text-sm text-white/70">
            Showing <span className="font-semibold text-white">{(page - 1) * pageSize + 1}</span> to{' '}
            <span className="font-semibold text-white">{Math.min(page * pageSize, total)}</span> of{' '}
            <span className="font-semibold text-white">{total}</span> cases
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handlePageChange(page - 1)}
              disabled={!hasPrev}
              className="rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white transition-[background-color,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-30"
            >
              Previous
            </button>
            <div className="rounded-lg border border-[#FFCA40]/30 bg-[#FFCA40]/20 px-4 py-2 text-sm font-semibold text-white">
              Page {page}
            </div>
            <button
              type="button"
              onClick={() => handlePageChange(page + 1)}
              disabled={!hasNext}
              className="rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white transition-[background-color,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-30"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
