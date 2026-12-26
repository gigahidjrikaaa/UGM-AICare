/**
 * Admin Flagged Chats Page
 * Flagged sessions that build up into patient history / summary / facts
 * Features: summary stats, category tags, status filters, search, quick status changes, bulk ops
 */

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import toast from 'react-hot-toast';
import { FiFlag, FiRefreshCw } from 'react-icons/fi';
import { AdminButton, AdminPageHeader, EmptyState } from '@/components/ui/admin/kit';
import { CareQueueNav } from '@/components/ui/admin/AdminSectionNav';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import NoteInputDialog from '@/components/ui/NoteInputDialog';
import { apiCall } from '@/utils/adminApi';
import { FlagCard } from './components/FlagCard';
import { FlagsFilterBar } from './components/FlagsFilterBar';
import type { CategoryValue, FlagItem, FlagSummary } from './components/flagTypes';

export default function FlagsPage() {
  const { t } = useI18n();
  const [flags, setFlags] = useState<FlagItem[]>([]);
  const [summary, setSummary] = useState<FlagSummary | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Record<number, boolean>>({});
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [confirmBulkClose, setConfirmBulkClose] = useState(false);
  const [bulkTagDialogOpen, setBulkTagDialogOpen] = useState(false);

  const loadFlags = useCallback(async () => {
    try {
      setLoading(true);
      const q = statusFilter
        ? `?status_filter=${encodeURIComponent(statusFilter)}`
        : '';
      const data = await apiCall<FlagItem[]>(`/api/v1/admin/flags${q}`);
      setFlags(data);
      setSelected({});
    } catch (err) {
      console.error('Failed to load flags:', err);
      toast.error('Failed to load flags');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  const loadSummary = useCallback(async () => {
    try {
      const data = await apiCall<FlagSummary>('/api/v1/admin/flags/summary');
      setSummary(data);
    } catch {
      // Non-critical, silently fail
    }
  }, []);

  useEffect(() => {
    void loadFlags();
  }, [loadFlags]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const updateFlag = useCallback(
    async (id: number, payload: Partial<FlagItem>) => {
      try {
        await apiCall<FlagItem>(`/api/v1/admin/flags/${id}`, {
          method: 'PUT',
          body: JSON.stringify({
            status: payload.status,
            reason: payload.reason,
            tags: payload.tags,
            notes: payload.notes,
          }),
        });
        await loadFlags();
        await loadSummary();
        toast.success('Flag updated');
      } catch (err) {
        console.error('Failed to update flag:', err);
        toast.error('Failed to update flag');
      }
    },
    [loadFlags, loadSummary],
  );

  const cycleStatus = useCallback(
    (flag: FlagItem) => {
      const order = ['open', 'reviewing', 'resolved'];
      const idx = order.indexOf(flag.status);
      const next = order[(idx + 1) % order.length];
      void updateFlag(flag.id, { status: next });
    },
    [updateFlag],
  );

  const addCategoryTag = useCallback(
    (flag: FlagItem, category: CategoryValue) => {
      const currentTags = flag.tags || [];
      if (currentTags.includes(category)) return;
      void updateFlag(flag.id, { tags: [...currentTags, category] });
    },
    [updateFlag],
  );

  const removeTag = useCallback(
    (flag: FlagItem, tag: string) => {
      const currentTags = flag.tags || [];
      void updateFlag(flag.id, { tags: currentTags.filter((t) => t !== tag) });
    },
    [updateFlag],
  );

  const filteredFlags = useMemo(() => {
    let result = flags;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (f) =>
          f.session_id.toLowerCase().includes(q) ||
          f.reason?.toLowerCase().includes(q) ||
          f.notes?.toLowerCase().includes(q),
      );
    }
    if (categoryFilter) {
      result = result.filter((f) => f.tags?.includes(categoryFilter));
    }
    return result;
  }, [flags, searchQuery, categoryFilter]);

  const selectedIds = useMemo(
    () =>
      Object.entries(selected)
        .filter(([, v]) => v)
        .map(([k]) => Number(k)),
    [selected],
  );
  const allSelected =
    filteredFlags.length > 0 && selectedIds.length === filteredFlags.length;
  const anySelected = selectedIds.length > 0;

  const toggleAll = useCallback(
    (value: boolean) => {
      const next: Record<number, boolean> = {};
      if (value) filteredFlags.forEach((f) => { next[f.id] = true; });
      setSelected(next);
    },
    [filteredFlags],
  );

  const toggleSelect = useCallback((id: number, checked: boolean) => {
    setSelected((prev) => ({ ...prev, [id]: checked }));
  }, []);

  const toggleExpand = useCallback((id: number) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  const executeBulkClose = useCallback(async () => {
    if (!anySelected) return;
    try {
      await apiCall('/api/v1/admin/flags/bulk-close', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds, status: 'resolved' }),
      });
      toast.success(`${selectedIds.length} flag(s) closed`);
      await loadFlags();
      await loadSummary();
    } catch (err) {
      console.error('Failed to bulk close flags:', err);
      toast.error('Failed to close selected flags');
    }
  }, [anySelected, loadFlags, loadSummary, selectedIds]);

  const executeBulkAddTag = useCallback(
    async (rawTag: string) => {
      const tag = rawTag.trim();
      setBulkTagDialogOpen(false);
      if (!anySelected || !tag) return;
      try {
        await apiCall('/api/v1/admin/flags/bulk-tag', {
          method: 'POST',
          body: JSON.stringify({ ids: selectedIds, tags: [tag], mode: 'add' }),
        });
        toast.success(`Tag "${tag}" added to ${selectedIds.length} flag(s)`);
        await loadFlags();
      } catch (err) {
        console.error('Failed to bulk add tag:', err);
        toast.error('Failed to add tag to selected flags');
      }
    },
    [anySelected, loadFlags, selectedIds],
  );

  const openCount = useMemo(
    () => summary?.open_count ?? flags.filter((f) => f.status === 'open').length,
    [summary?.open_count, flags],
  );
  const reviewingCount = useMemo(
    () => flags.filter((f) => f.status === 'reviewing').length,
    [flags],
  );
  const resolvedCount = useMemo(
    () => flags.filter((f) => f.status === 'resolved').length,
    [flags],
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('admin.flags.title')}
        icon={<FiFlag aria-hidden="true" size={22} />}
        subtitle={t('admin.flags.subtitle')}
        actions={
          <AdminButton
            onClick={() => {
              void loadFlags();
              void loadSummary();
            }}
          >
            <FiRefreshCw aria-hidden="true" size={14} /> {t('admin.flags.refresh')}
          </AdminButton>
        }
      />
      <CareQueueNav />

      <FlagsFilterBar
        openCount={openCount}
        reviewingCount={reviewingCount}
        resolvedCount={resolvedCount}
        searchQuery={searchQuery}
        statusFilter={statusFilter}
        categoryFilter={categoryFilter}
        allSelected={allSelected}
        anySelected={anySelected}
        selectedCount={selectedIds.length}
        onSearchChange={setSearchQuery}
        onStatusFilterChange={setStatusFilter}
        onCategoryFilterChange={setCategoryFilter}
        onToggleAll={toggleAll}
        onBulkClose={() => anySelected && setConfirmBulkClose(true)}
        onBulkAddTag={() => anySelected && setBulkTagDialogOpen(true)}
      />

      {loading && (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-xl border border-white/10 bg-white/5"
            />
          ))}
        </div>
      )}

      {!loading && filteredFlags.length === 0 && (
        <EmptyState
          icon={<FiFlag size={40} />}
          title={
            flags.length === 0
              ? t('admin.flags.empty_all')
              : t('admin.flags.empty_filtered')
          }
        />
      )}

      {!loading && filteredFlags.length > 0 && (
        <div className="space-y-3">
          {filteredFlags.map((flag) => (
            <FlagCard
              key={flag.id}
              flag={flag}
              isSelected={!!selected[flag.id]}
              isExpanded={expandedId === flag.id}
              onToggleSelect={toggleSelect}
              onToggleExpand={toggleExpand}
              onCycleStatus={cycleStatus}
              onUpdateFlag={(id, payload) => void updateFlag(id, payload)}
              onAddCategoryTag={addCategoryTag}
              onRemoveTag={removeTag}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmBulkClose}
        title={t('admin.flags.bulk_close_title')}
        message={`Close ${selectedIds.length} selected flag(s) as resolved?`}
        confirmLabel="Close Selected"
        variant="warning"
        onConfirm={() => void executeBulkClose()}
        onCancel={() => setConfirmBulkClose(false)}
      />

      <NoteInputDialog
        isOpen={bulkTagDialogOpen}
        title={t('admin.flags.bulk_tag_title')}
        message={`Enter a tag to add to ${selectedIds.length} selected flag(s).`}
        inputLabel="Tag"
        inputPlaceholder="e.g. follow_up"
        confirmLabel="Add Tag"
        cancelLabel="Cancel"
        onConfirm={(tag) => void executeBulkAddTag(tag)}
        onCancel={() => setBulkTagDialogOpen(false)}
      />
    </div>
  );
}
