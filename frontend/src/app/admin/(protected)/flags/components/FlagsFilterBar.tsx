'use client';

import {
  FiAlertCircle,
  FiCheckCircle,
  FiChevronDown,
  FiEye,
  FiSearch,
} from 'react-icons/fi';
import { Button } from '@/components/ui/Button';
import { FLAG_CATEGORIES } from './flagTypes';

interface FlagsFilterBarProps {
  openCount: number;
  reviewingCount: number;
  resolvedCount: number;
  searchQuery: string;
  statusFilter: string;
  categoryFilter: string;
  allSelected: boolean;
  anySelected: boolean;
  selectedCount: number;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onCategoryFilterChange: (value: string) => void;
  onToggleAll: (checked: boolean) => void;
  onBulkClose: () => void;
  onBulkAddTag: () => void;
}

export function FlagsFilterBar({
  openCount,
  reviewingCount,
  resolvedCount,
  searchQuery,
  statusFilter,
  categoryFilter,
  allSelected,
  anySelected,
  selectedCount,
  onSearchChange,
  onStatusFilterChange,
  onCategoryFilterChange,
  onToggleAll,
  onBulkClose,
  onBulkAddTag,
}: FlagsFilterBarProps) {
  return (
    <>
      <div className="rounded-xl border border-white/10 p-4">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div className="flex items-center gap-1.5">
            <FiAlertCircle className="text-yellow-400" size={15} />
            <span className="text-white/50">Open:</span>
            <span className="font-semibold text-white">{openCount}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <FiEye className="text-blue-400" size={15} />
            <span className="text-white/50">Reviewing:</span>
            <span className="font-semibold text-white">{reviewingCount}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <FiCheckCircle className="text-green-400" size={15} />
            <span className="text-white/50">Resolved:</span>
            <span className="font-semibold text-white">{resolvedCount}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-sm flex-1">
          <FiSearch
            className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
            size={15}
          />
          <input
            type="text"
            placeholder="Search by session ID, reason, or notes..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-sm text-white placeholder:text-white/30 focus:border-white/30 focus:outline-none"
          />
        </div>

        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="cursor-pointer appearance-none rounded-lg border border-white/10 bg-white/5 py-2 pl-3 pr-8 text-sm text-white focus:border-white/30 focus:outline-none"
          >
            <option value="" className="bg-gray-800">
              All Statuses
            </option>
            <option value="open" className="bg-gray-800">
              Open
            </option>
            <option value="reviewing" className="bg-gray-800">
              Reviewing
            </option>
            <option value="resolved" className="bg-gray-800">
              Resolved
            </option>
          </select>
          <FiChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40"
            size={14}
          />
        </div>

        <div className="relative">
          <select
            value={categoryFilter}
            onChange={(e) => onCategoryFilterChange(e.target.value)}
            className="cursor-pointer appearance-none rounded-lg border border-white/10 bg-white/5 py-2 pl-3 pr-8 text-sm text-white focus:border-white/30 focus:outline-none"
          >
            <option value="" className="bg-gray-800">
              All Categories
            </option>
            {FLAG_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value} className="bg-gray-800">
                {cat.label}
              </option>
            ))}
          </select>
          <FiChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40"
            size={14}
          />
        </div>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-white/70">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={(e) => onToggleAll(e.target.checked)}
              className="rounded"
            />
            Select all
          </label>
          {anySelected && (
            <span className="text-xs text-white/50">{selectedCount} selected</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="text-xs text-white"
            disabled={!anySelected}
            onClick={onBulkClose}
          >
            Close Selected
          </Button>
          <Button
            variant="outline"
            className="text-xs text-white"
            disabled={!anySelected}
            onClick={onBulkAddTag}
          >
            Add Tag
          </Button>
        </div>
      </div>
    </>
  );
}
