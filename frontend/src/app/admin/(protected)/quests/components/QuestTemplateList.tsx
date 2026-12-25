'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';
import {
  FiCheck,
  FiClock,
  FiEdit2,
  FiSearch,
  FiToggleLeft,
  FiToggleRight,
  FiX,
} from 'react-icons/fi';
import type { QuestTemplate } from '@/types/admin/quests';
import { QUEST_CATEGORIES, QUEST_DIFFICULTIES } from './questConstants';

const QuestTemplateCard = memo(function QuestTemplateCard({
  template,
  onEdit,
  onToggle,
}: {
  template: QuestTemplate;
  onEdit: (template: QuestTemplate) => void;
  onToggle: (id: number, activate: boolean) => void;
}) {
  return (
    <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 shadow-sm shadow-[#00153a]/20 transition hover:border-[#FFCA40]/40">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white/60">
              {template.code}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                template.is_active
                  ? 'border border-emerald-400/50 bg-emerald-400/10 text-emerald-200'
                  : 'border border-white/10 bg-white/5 text-white/50'
              }`}
            >
              {template.is_active ? (
                <>
                  <FiToggleRight className="h-3 w-3" /> Active
                </>
              ) : (
                <>
                  <FiToggleLeft className="h-3 w-3" /> Inactive
                </>
              )}
            </span>
          </div>
          <h3 className="mt-1 text-lg font-semibold text-white">{template.name}</h3>
          <p className="mt-1 text-sm text-white/70">{template.short_description}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(template)}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/70 transition hover:border-white/30 hover:text-white"
          >
            <FiEdit2 className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => onToggle(template.id, !template.is_active)}
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              template.is_active
                ? 'border border-red-400/40 text-red-300 hover:border-red-300 hover:text-red-200'
                : 'border border-emerald-400/40 text-emerald-300 hover:border-emerald-300 hover:text-emerald-200'
            }`}
          >
            {template.is_active ? (
              <FiX className="h-3.5 w-3.5" />
            ) : (
              <FiCheck className="h-3.5 w-3.5" />
            )}
            {template.is_active ? 'Deactivate' : 'Activate'}
          </button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-xs text-white/70">
          <p className="uppercase tracking-wide text-white/40">Category</p>
          <p className="mt-1 text-sm font-semibold text-white">
            {template.category.toUpperCase()}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-xs text-white/70">
          <p className="uppercase tracking-wide text-white/40">Difficulty</p>
          <p className="mt-1 text-sm font-semibold text-white">
            {template.difficulty.toUpperCase()}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-xs text-white/70">
          <p className="uppercase tracking-wide text-white/40">Duration</p>
          <p className="mt-1 text-sm font-semibold text-white">
            {template.recommended_duration_minutes} min
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-xs text-white/70">
          <p className="uppercase tracking-wide text-white/40">Rewards</p>
          <p className="mt-1 text-sm font-semibold text-white">
            {template.base_xp} XP • {template.base_joy} JOY • {template.base_harmony} Harmony
          </p>
        </div>
      </div>

      {template.extra_data && Object.keys(template.extra_data).length > 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#010c20]/80 px-3 py-2">
          <p className="text-xs uppercase tracking-wide text-white/40">Metadata</p>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all font-mono text-[11px] text-[#FFCA40]/90">
            {JSON.stringify(template.extra_data, null, 2)}
          </pre>
        </div>
      ) : null}
    </div>
  );
});

interface QuestTemplateListProps {
  templates?: QuestTemplate[];
  isLoading: boolean;
  isError: boolean;
  search: string;
  includeInactive: boolean;
  categoryFilter: string;
  difficultyFilter: string;
  onSearchChange: (value: string) => void;
  onIncludeInactiveChange: (value: boolean) => void;
  onCategoryFilterChange: (value: string) => void;
  onDifficultyFilterChange: (value: string) => void;
  onEdit: (template: QuestTemplate) => void;
  onToggle: (id: number, activate: boolean) => void;
}

export function QuestTemplateList({
  templates,
  isLoading,
  isError,
  search,
  includeInactive,
  categoryFilter,
  difficultyFilter,
  onSearchChange,
  onIncludeInactiveChange,
  onCategoryFilterChange,
  onDifficultyFilterChange,
  onEdit,
  onToggle,
}: QuestTemplateListProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: 0.05 }}
      className="rounded-3xl border border-white/10 bg-[#010c20]/70 p-6 shadow-lg shadow-[#00153a]/25 backdrop-blur"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Template Library</h2>
          <p className="text-xs uppercase tracking-wide text-white/50">
            {templates?.length ?? 0} templates
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-xl border border-white/15 bg-[#021230] px-3">
            <FiSearch className="mr-2 text-white/40" />
            <input
              className="w-40 bg-transparent py-2 text-sm text-white outline-none placeholder:text-white/40"
              placeholder="Search templates"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </div>
          <select
            className="rounded-xl border border-white/15 bg-[#021230] px-3 py-2 text-sm text-white focus:border-[#FFCA40] focus:outline-none"
            value={categoryFilter}
            onChange={(event) => onCategoryFilterChange(event.target.value)}
          >
            <option value="all">All Categories</option>
            {QUEST_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category.toUpperCase()}
              </option>
            ))}
          </select>
          <select
            className="rounded-xl border border-white/15 bg-[#021230] px-3 py-2 text-sm text-white focus:border-[#FFCA40] focus:outline-none"
            value={difficultyFilter}
            onChange={(event) => onDifficultyFilterChange(event.target.value)}
          >
            <option value="all">All Difficulties</option>
            {QUEST_DIFFICULTIES.map((difficulty) => (
              <option key={difficulty} value={difficulty}>
                {difficulty.toUpperCase()}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/70 transition hover:border-white/20 hover:text-white">
            <input
              type="checkbox"
              className="accent-[#FFCA40]"
              checked={includeInactive}
              onChange={(event) => onIncludeInactiveChange(event.target.checked)}
            />
            Show inactive
          </label>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {isLoading ? (
          <div className="flex h-40 items-center justify-center text-sm text-white/60">
            <FiClock className="mr-2 animate-spin text-[#FFCA40]" />
            Loading quest templates...
          </div>
        ) : isError ? (
          <div className="flex h-40 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 text-sm text-red-200">
            Failed to load quest templates. Please try again.
          </div>
        ) : templates && templates.length > 0 ? (
          templates.map((template) => (
            <QuestTemplateCard
              key={template.id}
              template={template}
              onEdit={onEdit}
              onToggle={onToggle}
            />
          ))
        ) : (
          <div className="flex h-40 items-center justify-center text-sm text-white/60">
            No quest templates found for the current filters.
          </div>
        )}
      </div>
    </motion.section>
  );
}
