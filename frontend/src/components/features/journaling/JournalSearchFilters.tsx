"use client";

import React, { useState, useEffect } from 'react';
import { FiSearch, FiFilter, FiX, FiCalendar, FiTag } from 'react-icons/fi';
import { searchJournalEntries, getAllUserTags } from '@/services/api';
import { SanctuaryButton, SanctuaryCard } from '@/components/ui/SanctuaryPrimitives';
import { FOCUS_RING, SANCTUARY_MOTION, SANCTUARY_SURFACES } from '@/lib/designSystem';
import type { JournalEntryItem } from '@/types/api';

interface JournalSearchFiltersProps {
  onResults: (entries: JournalEntryItem[]) => void;
  onLoadingChange: (loading: boolean) => void;
  className?: string;
}

interface Filters {
  searchQuery: string;
  valenceMin: number | null;
  valenceMax: number | null;
  arousalMin: number | null;
  arousalMax: number | null;
  dominanceMin: number | null;
  dominanceMax: number | null;
  selectedTags: string[];
  dateFrom: string;
  dateTo: string;
}

const PAD_ROWS: Array<{
  label: string;
  minField: 'valenceMin' | 'arousalMin' | 'dominanceMin';
  maxField: 'valenceMax' | 'arousalMax' | 'dominanceMax';
}> = [
  { label: 'Valence', minField: 'valenceMin', maxField: 'valenceMax' },
  { label: 'Arousal', minField: 'arousalMin', maxField: 'arousalMax' },
  { label: 'Dominance', minField: 'dominanceMin', maxField: 'dominanceMax' },
];

export default function JournalSearchFilters({
  onResults,
  onLoadingChange,
  className = '',
}: JournalSearchFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [isLoadingTags, setIsLoadingTags] = useState(false);

  const [filters, setFilters] = useState<Filters>({
    searchQuery: '',
    valenceMin: null,
    valenceMax: null,
    arousalMin: null,
    arousalMax: null,
    dominanceMin: null,
    dominanceMax: null,
    selectedTags: [],
    dateFrom: '',
    dateTo: '',
  });

  const [activeFiltersCount, setActiveFiltersCount] = useState(0);

  useEffect(() => {
    const fetchAllTags = async () => {
      setIsLoadingTags(true);
      try {
        const tags = await getAllUserTags();
        setAllTags(tags);
      } catch (error) {
        console.error('Error fetching tags:', error);
      } finally {
        setIsLoadingTags(false);
      }
    };
    fetchAllTags();
  }, []);

  useEffect(() => {
    let count = 0;
    if (filters.searchQuery) count++;
    if (filters.valenceMin !== null || filters.valenceMax !== null) count++;
    if (filters.arousalMin !== null || filters.arousalMax !== null) count++;
    if (filters.dominanceMin !== null || filters.dominanceMax !== null) count++;
    if (filters.selectedTags.length > 0) count++;
    if (filters.dateFrom || filters.dateTo) count++;
    setActiveFiltersCount(count);
  }, [filters]);

  const handleSearch = async () => {
    onLoadingChange(true);
    try {
      const results = await searchJournalEntries({
        search_query: filters.searchQuery || undefined,
        valence_min: filters.valenceMin ?? undefined,
        valence_max: filters.valenceMax ?? undefined,
        arousal_min: filters.arousalMin ?? undefined,
        arousal_max: filters.arousalMax ?? undefined,
        inferred_dominance_min: filters.dominanceMin ?? undefined,
        inferred_dominance_max: filters.dominanceMax ?? undefined,
        tags: filters.selectedTags.length > 0 ? filters.selectedTags : undefined,
        date_from: filters.dateFrom || undefined,
        date_to: filters.dateTo || undefined,
      });
      onResults(results);
    } catch (error) {
      console.error('Error searching entries:', error);
      onResults([]);
    } finally {
      onLoadingChange(false);
    }
  };

  const handleClearFilters = () => {
    setFilters({
      searchQuery: '',
      valenceMin: null,
      valenceMax: null,
      arousalMin: null,
      arousalMax: null,
      dominanceMin: null,
      dominanceMax: null,
      selectedTags: [],
      dateFrom: '',
      dateTo: '',
    });
    onResults([]);
  };

  const setPadFilterValue = (
    field:
      | 'valenceMin'
      | 'valenceMax'
      | 'arousalMin'
      | 'arousalMax'
      | 'dominanceMin'
      | 'dominanceMax',
    rawValue: string,
  ) => {
    if (rawValue === '') {
      setFilters((prev) => ({ ...prev, [field]: null }));
      return;
    }

    const parsed = Number.parseFloat(rawValue);
    if (Number.isNaN(parsed)) return;

    const clipped = Math.max(-1, Math.min(1, parsed));
    setFilters((prev) => ({ ...prev, [field]: clipped }));
  };

  const toggleTag = (tag: string) => {
    setFilters((prev) => ({
      ...prev,
      selectedTags: prev.selectedTags.includes(tag)
        ? prev.selectedTags.filter((t) => t !== tag)
        : [...prev.selectedTags, tag],
    }));
  };

  return (
    <SanctuaryCard padding="md" className={className}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="group relative flex-1">
          <FiSearch
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 transition-colors duration-200 group-focus-within:text-[#FFCA40] motion-reduce:transition-none"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Search journal entries"
            placeholder="Search entries by content..."
            value={filters.searchQuery}
            onChange={(e) => setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className={`${SANCTUARY_SURFACES.input} pl-10`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SanctuaryButton
            variant="secondary"
            size="md"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded(!isExpanded)}
            className="relative"
          >
            <FiFilter className="h-4 w-4" aria-hidden="true" />
            <span>Filters</span>
            {activeFiltersCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-[#FFCA40] px-1 text-[11px] font-semibold text-[#000B1F] tabular-nums">
                {activeFiltersCount}
              </span>
            )}
          </SanctuaryButton>

          <SanctuaryButton variant="primary" size="md" onClick={handleSearch}>
            <FiSearch className="h-4 w-4" aria-hidden="true" />
            <span>Search</span>
          </SanctuaryButton>

          {activeFiltersCount > 0 && (
            <SanctuaryButton variant="terracotta" size="md" onClick={handleClearFilters}>
              <FiX className="h-4 w-4" aria-hidden="true" />
              <span>Clear</span>
            </SanctuaryButton>
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="mt-5 space-y-5 border-t border-white/10 pt-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-300">
                <FiFilter className="h-3.5 w-3.5 text-[#FFCA40]" aria-hidden="true" />
                PAD Range (-1 to 1)
              </p>
              <div className="space-y-2">
                {PAD_ROWS.map(({ label, minField, maxField }) => (
                  <div
                    key={label}
                    className="grid grid-cols-[72px_1fr_auto_1fr] items-center gap-2"
                  >
                    <span className="text-xs text-slate-400">{label}</span>
                    <input
                      type="number"
                      aria-label={`${label} minimum`}
                      min={-1}
                      max={1}
                      step={0.1}
                      value={filters[minField] ?? ''}
                      onChange={(e) => setPadFilterValue(minField, e.target.value)}
                      className={`${SANCTUARY_SURFACES.input} min-h-10 px-2.5 py-1.5 text-xs tabular-nums`}
                      placeholder="Min"
                    />
                    <span className="text-xs text-slate-500">to</span>
                    <input
                      type="number"
                      aria-label={`${label} maximum`}
                      min={-1}
                      max={1}
                      step={0.1}
                      value={filters[maxField] ?? ''}
                      onChange={(e) => setPadFilterValue(maxField, e.target.value)}
                      className={`${SANCTUARY_SURFACES.input} min-h-10 px-2.5 py-1.5 text-xs tabular-nums`}
                      placeholder="Max"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-300">
                <FiCalendar className="h-3.5 w-3.5 text-[#FFCA40]" aria-hidden="true" />
                Date Range
              </p>
              <div className="flex flex-col gap-2">
                <input
                  type="date"
                  aria-label="Date from"
                  value={filters.dateFrom}
                  onChange={(e) => setFilters((prev) => ({ ...prev, dateFrom: e.target.value }))}
                  className={`${SANCTUARY_SURFACES.input} min-h-10 text-xs tabular-nums`}
                />
                <input
                  type="date"
                  aria-label="Date to"
                  value={filters.dateTo}
                  onChange={(e) => setFilters((prev) => ({ ...prev, dateTo: e.target.value }))}
                  className={`${SANCTUARY_SURFACES.input} min-h-10 text-xs tabular-nums`}
                />
              </div>
            </div>

            <div>
              <p className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-300">
                <FiTag className="h-3.5 w-3.5 text-[#8BB8E8]" aria-hidden="true" />
                Reflection Tags
              </p>
              <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto pr-1">
                {isLoadingTags ? (
                  <p className="text-xs text-slate-400">Loading tags...</p>
                ) : allTags.length > 0 ? (
                  allTags.map((tag) => {
                    const selected = filters.selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleTag(tag)}
                        className={`inline-flex min-h-8 items-center rounded-lg border px-2.5 py-1 text-xs font-medium ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING} ${
                          selected
                            ? 'border-[#8BB8E8]/60 bg-[#8BB8E8]/22 text-[#CFE2F7]'
                            : 'border-white/10 bg-[#021029]/75 text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#8BB8E8]/35 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#8BB8E8]'
                        }`}
                      >
                        #{tag}
                      </button>
                    );
                  })
                ) : (
                  <p className="text-xs text-slate-400">No tags available yet</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </SanctuaryCard>
  );
}
