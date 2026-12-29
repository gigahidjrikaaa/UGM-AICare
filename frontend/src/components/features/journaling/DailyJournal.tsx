// frontend/src/components/features/journaling/DailyJournal.tsx
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '@/services/api';
import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';
import { FiPlusSquare, FiBookOpen, FiLoader, FiMessageSquare } from 'react-icons/fi';
import ReactMarkdown from 'react-markdown';
import {
  SanctuaryAlert,
  SanctuaryBadge,
  SanctuaryButton,
  SanctuaryCard,
} from '@/components/ui/SanctuaryPrimitives';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';
import type { JournalEntryItem } from '@/types/api';

interface DailyJournalProps {
  onOpenModalRequest: (date?: string) => void;
  refreshKey?: number;
  displayMode?: 'all' | 'search';
  searchResults?: JournalEntryItem[];
}

const formatPadValue = (value?: number | null): string =>
  typeof value === 'number' ? value.toFixed(2) : 'N/A';

const hasPadSignals = (entry: JournalEntryItem): boolean =>
  typeof entry.valence === 'number' ||
  typeof entry.arousal === 'number' ||
  typeof entry.inferred_dominance === 'number';

export default function DailyJournal({
  onOpenModalRequest,
  refreshKey,
  displayMode = 'all',
  searchResults = [],
}: DailyJournalProps) {
  const [allEntries, setAllEntries] = useState<JournalEntryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAllEntries = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<JournalEntryItem[]>('/journal/');
      response.data.sort(
        (a, b) => new Date(b.entry_date).getTime() - new Date(a.entry_date).getTime(),
      );
      setAllEntries(response.data);
    } catch (err) {
      console.error('Error fetching all journal entries:', err);
      setError('Failed to load journal entries.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (displayMode === 'all') {
      fetchAllEntries();
    }
  }, [fetchAllEntries, refreshKey, displayMode]);

  const entriesToDisplay = displayMode === 'search' ? searchResults : allEntries;
  const title =
    displayMode === 'search'
      ? `Search Results (${entriesToDisplay.length})`
      : 'Your Journal Entries';

  return (
    <SanctuaryCard padding="md" className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <h2 className="flex items-center gap-2.5 text-lg font-semibold text-[#F8FAFC] sm:text-xl">
          <FiBookOpen className="h-5 w-5 text-[#8BB8E8]" aria-hidden="true" />
          <span>{title}</span>
        </h2>
        <SanctuaryButton
          variant="primary"
          size="sm"
          onClick={() => onOpenModalRequest(format(new Date(), 'yyyy-MM-dd'))}
        >
          <FiPlusSquare className="h-4 w-4" aria-hidden="true" />
          <span>Write Today&apos;s Entry</span>
        </SanctuaryButton>
      </div>

      {isLoading && displayMode === 'all' && (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-300">
          <FiLoader className="h-4 w-4 animate-spin text-[#FFCA40] motion-reduce:animate-none" aria-hidden="true" />
          <span>Loading entries...</span>
        </div>
      )}

      {error && !isLoading && (
        <SanctuaryAlert tone="terracotta">
          <span>{error}</span>
        </SanctuaryAlert>
      )}

      {!isLoading && !error && entriesToDisplay.length === 0 && (
        <div className="rounded-xl bg-[#021029]/65 px-4 py-12 text-center">
          <FiBookOpen className="mx-auto mb-2.5 h-6 w-6 text-[#8BB8E8]/80" aria-hidden="true" />
          <p className="text-sm text-slate-300">
            {displayMode === 'search'
              ? 'No entries match your search criteria.'
              : 'No journal entries yet.'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {displayMode === 'search'
              ? 'Try clearing a filter or broadening your date range.'
              : 'Take a quiet moment whenever you are ready to write.'}
          </p>
        </div>
      )}

      {!isLoading && !error && entriesToDisplay.length > 0 && (
        <div className="max-h-[calc(100vh-20rem)] space-y-3.5 overflow-y-auto pr-1 md:max-h-[60vh]">
          {entriesToDisplay.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => onOpenModalRequest(entry.entry_date)}
              className={`block w-full rounded-xl border border-white/10 bg-[#021029]/75 p-4 text-left sm:p-5 ${SANCTUARY_MOTION.surface} active:scale-[0.99] [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#071A42]/60 ${FOCUS_RING}`}
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#FFCA40] sm:text-base">
                  {format(parseISO(entry.entry_date), 'EEEE, MMMM d, yyyy', { locale: id })}
                </h3>
              </div>

              {entry.tags && entry.tags.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {entry.tags.map((tag) => (
                    <SanctuaryBadge key={tag.id} tone="mist">
                      #{tag.tag_name}
                    </SanctuaryBadge>
                  ))}
                </div>
              )}

              {hasPadSignals(entry) && (
                <div className="mb-3 grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-[#04112E]/85 px-2.5 py-1.5 text-center">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-[#8BB8E8]">
                      Valence
                    </p>
                    <p className="text-xs font-medium text-[#F8FAFC] tabular-nums">
                      {formatPadValue(entry.valence)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#04112E]/85 px-2.5 py-1.5 text-center">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-[#E88D72]">
                      Arousal
                    </p>
                    <p className="text-xs font-medium text-[#F8FAFC] tabular-nums">
                      {formatPadValue(entry.arousal)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#04112E]/85 px-2.5 py-1.5 text-center">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-[#6EC4A7]">
                      Dominance
                    </p>
                    <p className="text-xs font-medium text-[#F8FAFC] tabular-nums">
                      {formatPadValue(entry.inferred_dominance)}
                    </p>
                  </div>
                </div>
              )}

              {entry.prompt && entry.prompt.text && (
                <div className="mb-3 rounded-lg border border-[#8BB8E8]/20 bg-[#8BB8E8]/10 px-3 py-2">
                  <p className="flex items-start gap-2 text-xs italic leading-relaxed text-[#EFE6D5]/85">
                    <FiMessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8BB8E8]" aria-hidden="true" />
                    <span>{entry.prompt.text}</span>
                  </p>
                </div>
              )}

              <div className="prose prose-invert prose-sm line-clamp-3 max-w-none leading-relaxed text-[#EFE6D5]">
                <ReactMarkdown components={{ p: 'span' }}>{entry.content}</ReactMarkdown>
              </div>

              <p className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs text-slate-400 tabular-nums">
                <span>{entry.word_count} words</span>
                <span>Updated {format(parseISO(entry.updated_at), 'Pp', { locale: id })}</span>
              </p>
            </button>
          ))}
        </div>
      )}
    </SanctuaryCard>
  );
}
