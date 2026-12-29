// frontend/src/components/features/journaling/JournalEntryModal.tsx
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { format, parseISO } from 'date-fns';
import {
  FiSave,
  FiLoader,
  FiX,
  FiMessageSquare,
  FiChevronDown,
  FiSmile,
  FiTag,
  FiPlus,
  FiBookOpen,
} from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import apiClient, {
  getActiveJournalPrompts,
  saveJournalEntry,
  getMyJournalReflections,
} from '@/services/api';
import type {
  JournalPromptResponse,
  JournalEntryItem,
  JournalReflectionPointResponse,
} from '@/types/api';
import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import {
  SanctuaryAlert,
  SanctuaryBadge,
  SanctuaryButton,
} from '@/components/ui/SanctuaryPrimitives';
import { FOCUS_RING, SANCTUARY_MOTION, SANCTUARY_SURFACES } from '@/lib/designSystem';
import ReflectionPointsPanel from './ReflectionPointsModal';
import AffectiveGrid from './AffectiveGrid';

interface JournalEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveSuccess: () => void;
  initialDate?: string;
}

export default function JournalEntryModal({
  isOpen,
  onClose,
  onSaveSuccess,
  initialDate,
}: JournalEntryModalProps) {
  const [entryDate, setEntryDate] = useState(initialDate || format(new Date(), 'yyyy-MM-dd'));
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingEntry, setIsFetchingEntry] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [prompts, setPrompts] = useState<JournalPromptResponse[]>([]);
  const [selectedPromptId, setSelectedPromptId] = useState<number | null>(null);
  const [isFetchingPrompts, setIsFetchingPrompts] = useState(false);

  const [reflectionPoints, setReflectionPoints] = useState<JournalReflectionPointResponse[]>([]);
  const [isFetchingReflections, setIsFetchingReflections] = useState(false);

  const [valence, setValence] = useState<number | null>(null);
  const [arousal, setArousal] = useState<number | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');

  const fetchEntryForDate = useCallback(async (dateToFetch: string) => {
    setIsFetchingEntry(true);
    setError(null);
    try {
      const response = await apiClient.get<JournalEntryItem>(`/journal/${dateToFetch}`, {
        validateStatus: (status) => (status >= 200 && status < 300) || status === 404,
      });

      if (response.status === 404) {
        setContent('');
        setSelectedPromptId(null);
        setValence(null);
        setArousal(null);
        setTags([]);
        toast('No entry for this date yet. How did the day feel?', {
          duration: 4000,
          position: 'bottom-center',
        });
      } else if (response.status >= 200 && response.status < 300) {
        setContent(response.data.content);
        setSelectedPromptId(response.data.prompt?.id || null);
        setValence(response.data.valence ?? null);
        setArousal(response.data.arousal ?? null);
        setTags(response.data.tags?.map((t) => t.tag_name) || []);
      } else {
        throw new Error(`Unexpected response status: ${response.status}`);
      }
    } catch (err: unknown) {
      console.error('Error fetching journal entry:', err);
      setError('Failed to load existing entry.');
      toast.error('Failed to load existing entry.');
    } finally {
      setIsFetchingEntry(false);
    }
  }, []);

  const fetchPrompts = useCallback(async () => {
    setIsFetchingPrompts(true);
    try {
      setPrompts(await getActiveJournalPrompts());
    } catch (err) {
      console.error('Error fetching prompts:', err);
      toast.error('Could not load journal prompts.');
    } finally {
      setIsFetchingPrompts(false);
    }
  }, []);

  const fetchReflectionPoints = useCallback(async () => {
    setIsFetchingReflections(true);
    try {
      setReflectionPoints(await getMyJournalReflections());
    } catch (err) {
      console.error('Error fetching reflection points:', err);
    } finally {
      setIsFetchingReflections(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      const dateToUse = initialDate || format(new Date(), 'yyyy-MM-dd');
      setEntryDate(dateToUse);
      fetchEntryForDate(dateToUse);
      if (prompts.length === 0) fetchPrompts();
      fetchReflectionPoints();
    } else {
      setContent('');
      setSelectedPromptId(null);
      setError(null);
      setReflectionPoints([]);
      setValence(null);
      setArousal(null);
      setTags([]);
      setNewTag('');
    }
  }, [isOpen, initialDate, fetchEntryForDate, fetchPrompts, prompts.length, fetchReflectionPoints]);

  const handleAddTag = () => {
    const trimmed = newTag.trim();
    if (!trimmed) return;
    if (!tags.includes(trimmed)) setTags([...tags, trimmed]);
    setNewTag('');
  };

  const handleSave = async () => {
    if (!content.trim()) {
      setError('Journal content cannot be empty.');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await saveJournalEntry({
        entry_date: entryDate,
        content,
        prompt_id: selectedPromptId,
        valence,
        arousal,
        tags,
      });
      toast.success('Journal entry saved!');
      onSaveSuccess();
      fetchReflectionPoints();
    } catch (err: unknown) {
      console.error('Error saving journal entry:', err);
      const message =
        err instanceof Error ? err.message : 'Failed to save entry. Please try again.';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedPromptText = prompts.find((p) => p.id === selectedPromptId)?.text;
  const showReflectionPanel = !isFetchingReflections && reflectionPoints.length > 0;
  const formattedDate = format(parseISO(entryDate), 'MMMM d, yyyy');
  const wordCount = content.trim()
    ? content.trim().split(/\s+/).filter((word) => word.length > 0).length
    : 0;

  return (
    <AccessibleDialog
      open={isOpen}
      onClose={onClose}
      size={showReflectionPanel ? '5xl' : '2xl'}
      title={`Journal · ${formattedDate}`}
      description="A quiet, private space to put your thoughts into words."
      icon={<FiBookOpen className="h-5 w-5 text-[#FFCA40]" aria-hidden="true" />}
      closeLabel="Close journal editor"
      panelClassName="border-white/10 bg-[#04112E] shadow-[0_24px_64px_-24px_rgba(0,0,0,0.8)]"
      bodyClassName="p-0"
      footer={
        <>
          <SanctuaryButton variant="ghost" size="md" onClick={onClose} disabled={isLoading}>
            Cancel
          </SanctuaryButton>
          <SanctuaryButton
            variant="primary"
            size="md"
            onClick={handleSave}
            disabled={isLoading || isFetchingEntry}
          >
            {isLoading ? (
              <FiLoader className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <FiSave className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isLoading ? 'Saving...' : 'Save Entry'}</span>
          </SanctuaryButton>
        </>
      }
    >
      <div className="flex flex-col lg:flex-row">
        {showReflectionPanel && (
          <aside className="order-2 w-full border-t border-white/10 bg-[#021029]/75 lg:order-1 lg:w-1/3 lg:min-w-72 lg:border-r lg:border-t-0">
            <ReflectionPointsPanel
              reflectionPoints={reflectionPoints}
              entryDate={formattedDate}
              isLoading={isFetchingReflections}
            />
          </aside>
        )}

        <div className="order-1 flex-1 space-y-5 p-5 sm:p-6 lg:order-2">
          {/* Prompt Selector */}
          <div>
            <label
              htmlFor="journal-prompt-select"
              className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-300"
            >
              <FiMessageSquare className="h-3.5 w-3.5 text-[#8BB8E8]" aria-hidden="true" />
              Writing Prompt (optional)
            </label>
            <div className="relative">
              <select
                id="journal-prompt-select"
                value={selectedPromptId ?? ''}
                onChange={(e) =>
                  setSelectedPromptId(e.target.value ? Number(e.target.value) : null)
                }
                disabled={isFetchingPrompts || isFetchingEntry || isLoading}
                className={`${SANCTUARY_SURFACES.input} appearance-none pr-9 disabled:opacity-50`}
              >
                <option value="" className="bg-[#04112E] text-[#F8FAFC]">
                  {isFetchingPrompts ? 'Loading prompts...' : 'Free writing (no prompt)'}
                </option>
                {prompts.map((prompt) => (
                  <option key={prompt.id} value={prompt.id} className="bg-[#04112E] text-[#F8FAFC]">
                    {prompt.text}
                  </option>
                ))}
              </select>
              <FiChevronDown
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </div>
            {selectedPromptText && (
              <p className="mt-2 rounded-xl border border-[#8BB8E8]/28 bg-[#8BB8E8]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#EFE6D5]">
                {selectedPromptText}
              </p>
            )}
          </div>

          {/* Affective Grid */}
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-300">
              <FiSmile className="h-3.5 w-3.5 text-[#6EC4A7]" aria-hidden="true" />
              How are you feeling today?
            </p>
            <div className="rounded-xl bg-[#021029]/75 p-4">
              <AffectiveGrid
                valence={valence}
                arousal={arousal}
                onChange={(v, a) => {
                  setValence(v);
                  setArousal(a);
                }}
                disabled={isFetchingEntry}
              />
            </div>
          </div>

          {/* Reflection Tags */}
          <div>
            <label
              htmlFor="journal-new-tag"
              className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-300"
            >
              <FiTag className="h-3.5 w-3.5 text-[#8BB8E8]" aria-hidden="true" />
              Reflection Tags (optional)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="journal-new-tag"
                type="text"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newTag.trim()) {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder="Add a reflection tag..."
                className={SANCTUARY_SURFACES.input}
                disabled={isFetchingEntry}
              />
              <SanctuaryButton
                variant="secondary"
                size="md"
                onClick={handleAddTag}
                disabled={isFetchingEntry || !newTag.trim()}
                aria-label="Add tag"
              >
                <FiPlus className="h-4 w-4" aria-hidden="true" />
              </SanctuaryButton>
            </div>
            {tags.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {tags.map((tag, index) => (
                  <SanctuaryBadge key={`${tag}-${index}`} tone="mist" className="pr-1.5">
                    <span>#{tag}</span>
                    <button
                      type="button"
                      aria-label={`Remove tag ${tag}`}
                      onClick={() => setTags(tags.filter((_, i) => i !== index))}
                      className={`rounded-sm p-0.5 text-[#8BB8E8] ${SANCTUARY_MOTION.control} [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#E88D72] ${FOCUS_RING}`}
                    >
                      <FiX size={12} aria-hidden="true" />
                    </button>
                  </SanctuaryBadge>
                ))}
              </div>
            )}
          </div>

          {/* Writing Canvas — Warm Parchment prose for reading comfort */}
          <div>
            <label
              htmlFor="journal-content"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-300"
            >
              Your reflection
            </label>
            <textarea
              id="journal-content"
              rows={9}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                selectedPromptId
                  ? 'Respond to the prompt above...'
                  : "What's on your mind today?"
              }
              className={`${SANCTUARY_SURFACES.input} min-h-48 resize-y bg-[#021029]/85 p-4 text-[15px] leading-relaxed text-[#EFE6D5] placeholder:text-slate-500`}
              disabled={isFetchingEntry || isLoading}
            />
            <p className="mt-1.5 text-right text-xs text-slate-400 tabular-nums">
              {wordCount} words
            </p>
          </div>

          {error && (
            <SanctuaryAlert tone="terracotta">
              <span>{error}</span>
            </SanctuaryAlert>
          )}
        </div>
      </div>
    </AccessibleDialog>
  );
}
