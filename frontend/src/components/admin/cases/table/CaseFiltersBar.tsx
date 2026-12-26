'use client';

import React, { useState } from 'react';
import { FiSearch, FiX } from 'react-icons/fi';
import type { CaseFilters, CaseSeverity, CaseStatus } from '@/types/admin/cases';

interface CaseFiltersBarProps {
  filters: CaseFilters;
  onFilterChange: (filters: CaseFilters) => void;
}

export function CaseFiltersBar({ filters, onFilterChange }: CaseFiltersBarProps) {
  const [searchInput, setSearchInput] = useState(filters.search || '');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onFilterChange({ ...filters, search: searchInput, page: 1 });
  };

  const hasActiveFilters = Boolean(
    filters.status ||
      filters.severity ||
      filters.assigned_to ||
      filters.unassigned ||
      filters.sla_breached,
  );

  return (
    <div className="space-y-4 rounded-lg border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
      <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
        <FiSearch className="text-[#FFCA40]" size={20} />
        Filter & Search Cases
      </h3>

      <form onSubmit={handleSearchSubmit} className="flex gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by user hash or summary..."
            className="w-full rounded-lg border border-white/20 bg-black/30 px-4 py-2.5 text-white placeholder-white/40 transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] focus:border-[#FFCA40] focus:outline-none focus:ring-1 focus:ring-[#FFCA40]/50"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                onFilterChange({ ...filters, search: undefined, page: 1 });
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 transition-colors hover:text-white/80"
              aria-label="Clear search"
            >
              <FiX size={18} />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="rounded-lg bg-[#FFCA40] px-6 py-2.5 font-semibold text-[#001D58] shadow-lg shadow-[#FFCA40]/20 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#FFD966]"
        >
          Search
        </button>
      </form>

      <details className="mt-3 border-t border-white/10 pt-2">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-white/85 focus-visible:outline-2 focus-visible:outline-[#FFCA40]">
          Filters{hasActiveFilters && ' · active'}
        </summary>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div>
            <label
              htmlFor="status-filter"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-white/60"
            >
              Status
            </label>
            <select
              id="status-filter"
              value={filters.status || ''}
              onChange={(e) =>
                onFilterChange({
                  ...filters,
                  status: (e.target.value as CaseStatus) || undefined,
                  page: 1,
                })
              }
              className="w-full rounded-lg border border-white/20 bg-black/30 px-3 py-2 text-white transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] focus:border-[#FFCA40] focus:outline-none focus:ring-1 focus:ring-[#FFCA40]/50"
            >
              <option value="">All Statuses</option>
              <option value="new">New</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="severity-filter"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-white/60"
            >
              Severity
            </label>
            <select
              id="severity-filter"
              value={filters.severity || ''}
              onChange={(e) =>
                onFilterChange({
                  ...filters,
                  severity: (e.target.value as CaseSeverity) || undefined,
                  page: 1,
                })
              }
              className="w-full rounded-lg border border-white/20 bg-black/30 px-3 py-2 text-white transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] focus:border-[#FFCA40] focus:outline-none focus:ring-1 focus:ring-[#FFCA40]/50"
            >
              <option value="">All Severities</option>
              <option value="low">Low</option>
              <option value="med">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="assignment-filter"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-white/60"
            >
              Assignment
            </label>
            <select
              id="assignment-filter"
              value={filters.unassigned ? 'unassigned' : filters.assigned_to || ''}
              onChange={(e) => {
                if (e.target.value === 'unassigned') {
                  onFilterChange({ ...filters, unassigned: true, assigned_to: undefined, page: 1 });
                } else if (e.target.value === '') {
                  onFilterChange({ ...filters, unassigned: undefined, assigned_to: undefined, page: 1 });
                } else {
                  onFilterChange({ ...filters, unassigned: undefined, assigned_to: e.target.value, page: 1 });
                }
              }}
              className="w-full rounded-lg border border-white/20 bg-black/30 px-3 py-2 text-white transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] focus:border-[#FFCA40] focus:outline-none focus:ring-1 focus:ring-[#FFCA40]/50"
            >
              <option value="">All Assignments</option>
              <option value="unassigned">Unassigned</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="sla-filter"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-white/60"
            >
              SLA Status
            </label>
            <label className="flex h-[42px] cursor-pointer items-center gap-2 rounded-lg border border-white/20 bg-black/30 px-3 py-2 transition-colors hover:bg-black/40">
              <input
                type="checkbox"
                id="sla-filter"
                checked={filters.sla_breached || false}
                onChange={(e) =>
                  onFilterChange({
                    ...filters,
                    sla_breached: e.target.checked || undefined,
                    page: 1,
                  })
                }
                className="rounded border-white/30 bg-black/30 text-[#FFCA40] focus:ring-[#FFCA40] focus:ring-offset-0"
              />
              <span className="text-sm text-white">SLA Breached</span>
            </label>
          </div>

          <div>
            <label
              htmlFor="pagesize-filter"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-white/60"
            >
              Per Page
            </label>
            <select
              id="pagesize-filter"
              value={filters.page_size || 20}
              onChange={(e) =>
                onFilterChange({
                  ...filters,
                  page_size: Number.parseInt(e.target.value, 10),
                  page: 1,
                })
              }
              className="w-full rounded-lg border border-white/20 bg-black/30 px-3 py-2 text-white transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] focus:border-[#FFCA40] focus:outline-none focus:ring-1 focus:ring-[#FFCA40]/50"
            >
              <option value="10">10 cases</option>
              <option value="20">20 cases</option>
              <option value="50">50 cases</option>
              <option value="100">100 cases</option>
            </select>
          </div>
        </div>
      </details>
    </div>
  );
}
