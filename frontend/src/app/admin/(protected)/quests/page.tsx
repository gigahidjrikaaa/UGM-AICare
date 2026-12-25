'use client';

import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FiZap } from 'react-icons/fi';
import { toast } from 'react-hot-toast';

import { useAdminSessionGuard } from '@/hooks/useAdminSessionGuard';
import {
  createQuestTemplate,
  fetchQuestTemplates,
  toggleQuestTemplateActivation,
  updateQuestTemplate,
} from '@/services/adminQuestApi';
import type { QuestTemplate } from '@/types/admin/quests';
import { QuestTemplateForm } from './components/QuestTemplateForm';
import { QuestTemplateList } from './components/QuestTemplateList';
import {
  DEFAULT_QUEST_FORM,
  extractQuestApiError,
  parseQuestExtraData,
  templateToFormState,
  type QuestFormState,
} from './components/questConstants';

export default function AdminQuestTemplatesPage() {
  const { isLoading, isValid } = useAdminSessionGuard();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [includeInactive, setIncludeInactive] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [formState, setFormState] = useState<QuestFormState>(DEFAULT_QUEST_FORM);
  const [editingTemplate, setEditingTemplate] = useState<QuestTemplate | null>(null);

  const queryKey = useMemo(
    () => [
      'admin-quest-templates',
      search,
      includeInactive,
      categoryFilter,
      difficultyFilter,
    ],
    [search, includeInactive, categoryFilter, difficultyFilter],
  );

  const templatesQuery = useQuery({
    queryKey,
    queryFn: () =>
      fetchQuestTemplates({
        search: search || undefined,
        includeInactive,
        category: categoryFilter !== 'all' ? categoryFilter : undefined,
        difficulty: difficultyFilter !== 'all' ? difficultyFilter : undefined,
      }),
  });

  const resetForm = useCallback(() => {
    setEditingTemplate(null);
    setFormState(DEFAULT_QUEST_FORM);
  }, []);

  const createMutation = useMutation({
    mutationFn: createQuestTemplate,
    onSuccess: () => {
      toast.success('Quest template created');
      queryClient.invalidateQueries({ queryKey });
      resetForm();
    },
    onError: (error: unknown) => {
      toast.error(extractQuestApiError(error, 'Failed to create quest template'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Record<string, unknown> }) =>
      updateQuestTemplate(id, payload),
    onSuccess: (_, variables) => {
      toast.success('Quest template updated');
      queryClient.invalidateQueries({ queryKey });
      if (editingTemplate && editingTemplate.id === variables.id) {
        resetForm();
      }
    },
    onError: (error: unknown) => {
      toast.error(extractQuestApiError(error, 'Failed to update quest template'));
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, activate }: { id: number; activate: boolean }) =>
      toggleQuestTemplateActivation(id, activate),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => {
      toast.error('Failed to update activation status');
    },
  });

  const handleEdit = useCallback((template: QuestTemplate) => {
    setEditingTemplate(template);
    setFormState(templateToFormState(template));
  }, []);

  const handleToggle = useCallback(
    (id: number, activate: boolean) => {
      toggleMutation.mutate({ id, activate });
    },
    [toggleMutation],
  );

  const handleSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const extraData = parseQuestExtraData(formState.extra_data_text);
      if (!extraData) return;

      const payload = {
        name: formState.name,
        short_description: formState.short_description,
        long_description: formState.long_description || undefined,
        category: formState.category,
        difficulty: formState.difficulty,
        recommended_duration_minutes: formState.recommended_duration_minutes,
        base_xp: formState.base_xp,
        base_joy: formState.base_joy,
        base_harmony: formState.base_harmony,
        extra_data: extraData,
      };

      if (editingTemplate) {
        updateMutation.mutate({ id: editingTemplate.id, payload });
      } else {
        createMutation.mutate({ ...payload, code: formState.code.trim() });
      }
    },
    [createMutation, editingTemplate, formState, updateMutation],
  );

  if (isLoading || !isValid) {
    return null;
  }

  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-white/10 bg-linear-to-br from-[#041a3c] via-[#001d58] to-[#041a3c] px-6 py-8 text-white shadow-[0_20px_45px_rgba(4,18,44,0.45)]">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="flex items-center gap-2 text-xs uppercase tracking-[0.35em] text-white/60">
              <FiZap className="h-4 w-4 text-[#FFCA40]" />
              Quest Engine
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-white">Quest Templates</h1>
            <p className="mt-3 max-w-2xl text-sm text-white/70">
              Create and manage quest templates used across the AICare Quest system.
              Configure metadata that defines required actions, rewards, and campaign
              behaviour.
            </p>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <QuestTemplateForm
          editingTemplate={editingTemplate}
          formState={formState}
          setFormState={setFormState}
          isSubmitting={createMutation.isPending || updateMutation.isPending}
          onReset={resetForm}
          onSubmit={handleSubmit}
        />

        <QuestTemplateList
          templates={templatesQuery.data}
          isLoading={templatesQuery.isLoading}
          isError={templatesQuery.isError}
          search={search}
          includeInactive={includeInactive}
          categoryFilter={categoryFilter}
          difficultyFilter={difficultyFilter}
          onSearchChange={setSearch}
          onIncludeInactiveChange={setIncludeInactive}
          onCategoryFilterChange={setCategoryFilter}
          onDifficultyFilterChange={setDifficultyFilter}
          onEdit={handleEdit}
          onToggle={handleToggle}
        />
      </div>
    </div>
  );
}
