'use client';

import { memo, useMemo, useState } from 'react';
import Link from 'next/link';
import { FiClock, FiMessageSquare } from 'react-icons/fi';
import {
  CATEGORY_COLORS,
  FLAG_CATEGORIES,
  STATUS_CONFIG,
  type CategoryValue,
  type FlagItem,
} from './flagTypes';

const InlineTagEditor = memo(function InlineTagEditor({
  tags,
  onAdd,
  onRemove,
}: {
  tags: string[];
  onAdd: (tag: string) => void;
  onRemove: (tag: string) => void;
}) {
  const [value, setValue] = useState('');

  const handleAdd = () => {
    const v = value.trim();
    if (!v || tags.includes(v)) return;
    onAdd(v);
    setValue('');
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {tags.map((t) => (
        <span
          key={t}
          className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-white/10 px-2 py-1 text-xs text-white/70"
        >
          {t}
          <button
            type="button"
            onClick={() => onRemove(t)}
            className="text-red-400 hover:text-red-300"
          >
            x
          </button>
        </span>
      ))}
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        placeholder="Add tag..."
        className="w-24 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-xs text-white placeholder:text-white/20 focus:border-white/30 focus:outline-none"
      />
      <button
        type="button"
        onClick={handleAdd}
        className="rounded-md border border-white/10 px-2 py-1 text-xs text-white/50 transition-colors hover:border-white/20 hover:text-white"
      >
        Add
      </button>
    </div>
  );
});

interface FlagCardProps {
  flag: FlagItem;
  isSelected: boolean;
  isExpanded: boolean;
  onToggleSelect: (id: number, checked: boolean) => void;
  onToggleExpand: (id: number) => void;
  onCycleStatus: (flag: FlagItem) => void;
  onUpdateFlag: (id: number, payload: Partial<FlagItem>) => void;
  onAddCategoryTag: (flag: FlagItem, category: CategoryValue) => void;
  onRemoveTag: (flag: FlagItem, tag: string) => void;
}

export const FlagCard = memo(function FlagCard({
  flag,
  isSelected,
  isExpanded,
  onToggleSelect,
  onToggleExpand,
  onCycleStatus,
  onUpdateFlag,
  onAddCategoryTag,
  onRemoveTag,
}: FlagCardProps) {
  const statusCfg = STATUS_CONFIG[flag.status] || STATUS_CONFIG.open;
  const StatusIcon = statusCfg.Icon;
  const categoryTags = useMemo(
    () => (flag.tags || []).filter((t) => FLAG_CATEGORIES.some((c) => c.value === t)),
    [flag.tags],
  );
  const customTags = useMemo(
    () => (flag.tags || []).filter((t) => !FLAG_CATEGORIES.some((c) => c.value === t)),
    [flag.tags],
  );

  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm">
      <div className="flex items-center gap-3 px-4 py-3">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={(e) => onToggleSelect(flag.id, e.target.checked)}
          className="shrink-0 rounded"
          aria-label={`Select flag ${flag.id}`}
        />

        <button
          type="button"
          onClick={() => onCycleStatus(flag)}
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors hover:opacity-80 ${statusCfg.bg} ${statusCfg.color}`}
          title={`Click to change status (current: ${flag.status})`}
        >
          <StatusIcon size={14} />
          {flag.status}
        </button>

        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-mono text-sm text-white">
            ...{flag.session_id.slice(-10)}
          </span>
          <span className="hidden text-xs text-white/30 sm:inline">#{flag.id}</span>
        </div>

        <div className="hidden flex-wrap items-center gap-1.5 md:flex">
          {categoryTags.map((tag) => {
            const cat = FLAG_CATEGORIES.find((c) => c.value === tag);
            const colorClass = cat
              ? CATEGORY_COLORS[cat.color]
              : 'bg-white/10 border-white/20 text-white/60';
            return (
              <span
                key={tag}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${colorClass}`}
              >
                {cat?.label || tag}
                <button
                  type="button"
                  onClick={() => onRemoveTag(flag, tag)}
                  className="hover:opacity-70"
                >
                  x
                </button>
              </span>
            );
          })}
          {customTags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white/60"
            >
              {tag}
              <button
                type="button"
                onClick={() => onRemoveTag(flag, tag)}
                className="hover:opacity-70"
              >
                x
              </button>
            </span>
          ))}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <FiClock className="text-white/30" size={13} />
          <span className="hidden text-xs text-white/40 sm:inline">
            {new Date(flag.created_at).toLocaleDateString()}
          </span>
          <Link
            href={`/admin/conversations/session/${flag.session_id}`}
            className="flex items-center gap-1 px-2 py-1 text-xs text-[#FFCA40] transition-colors hover:text-[#FFCA40]/80"
          >
            <FiMessageSquare size={13} />
            <span className="hidden sm:inline">View</span>
          </Link>
          <button
            type="button"
            onClick={() => onToggleExpand(flag.id)}
            className="px-2 py-1 text-xs text-white/40 transition-colors hover:text-white/70"
          >
            {isExpanded ? 'Collapse' : 'Expand'}
          </button>
        </div>
      </div>

      {flag.reason && !isExpanded && (
        <div className="px-4 pb-3 pl-[52px]">
          <p className="line-clamp-1 text-xs text-white/50">{flag.reason}</p>
        </div>
      )}

      {isExpanded && (
        <div className="space-y-4 border-t border-white/10 px-4 py-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/40">
                Reason
              </label>
              <textarea
                defaultValue={flag.reason || ''}
                onBlur={(e) => {
                  if (e.target.value !== (flag.reason || '')) {
                    onUpdateFlag(flag.id, { reason: e.target.value });
                  }
                }}
                className="min-h-[80px] w-full resize-y rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/20 focus:border-white/30 focus:outline-none"
                placeholder="Why was this session flagged?"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/40">
                Clinical Notes
              </label>
              <textarea
                defaultValue={flag.notes || ''}
                onBlur={(e) => {
                  if (e.target.value !== (flag.notes || '')) {
                    onUpdateFlag(flag.id, { notes: e.target.value });
                  }
                }}
                className="min-h-[80px] w-full resize-y rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/20 focus:border-white/30 focus:outline-none"
                placeholder="Add clinical observations, patient facts, etc."
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/40">
              Categories
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {FLAG_CATEGORIES.map((cat) => {
                const isActive = flag.tags?.includes(cat.value);
                const colorClass = CATEGORY_COLORS[cat.color];
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => {
                      if (isActive) {
                        onRemoveTag(flag, cat.value);
                      } else {
                        onAddCategoryTag(flag, cat.value);
                      }
                    }}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                      isActive
                        ? colorClass
                        : 'border-white/10 bg-white/5 text-white/40 hover:bg-white/10 hover:text-white/60'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-white/40">
              Custom Tags
            </label>
            <InlineTagEditor
              tags={customTags}
              onAdd={(tag) => onUpdateFlag(flag.id, { tags: [...(flag.tags || []), tag] })}
              onRemove={(tag) => onRemoveTag(flag, tag)}
            />
          </div>

          <div className="flex items-center gap-4 border-t border-white/5 pt-2 text-xs text-white/30">
            <span>Created: {new Date(flag.created_at).toLocaleString()}</span>
            <span>Updated: {new Date(flag.updated_at).toLocaleString()}</span>
            {flag.user_id && <span>User ID: {flag.user_id}</span>}
            {flag.flagged_by_admin_id && (
              <span>Flagged by Admin #{flag.flagged_by_admin_id}</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
