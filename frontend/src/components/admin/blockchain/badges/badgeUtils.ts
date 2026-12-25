import type { BadgeTemplateStatus } from '@/types/admin/badges';

export const AUTO_AWARD_ACTION_OPTIONS = [
  'manual_sync',
  'journal_saved',
  'quest_completed',
  'wellness_state_updated',
] as const;

export function formatTimestamp(ts?: string | null): string {
  if (!ts) return '-';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString();
}

export function statusClass(status: BadgeTemplateStatus): string {
  if (status === 'PUBLISHED') return 'border-emerald-300/30 bg-emerald-500/10 text-emerald-200';
  if (status === 'ARCHIVED') return 'border-white/20 bg-white/10 text-white/70';
  return 'border-amber-300/30 bg-amber-500/10 text-amber-200';
}

export function parseAutoAwardCriteria(
  enabled: boolean,
  action: string,
  criteriaRaw: string,
): { ok: true; value?: Record<string, unknown> } | { ok: false; error: string } {
  if (!enabled) {
    return { ok: true, value: undefined };
  }
  if (!action.trim()) {
    return { ok: false, error: 'Auto-award action is required when auto-award is enabled' };
  }
  if (!criteriaRaw.trim()) {
    return { ok: false, error: 'Auto-award criteria JSON is required when auto-award is enabled' };
  }
  try {
    const parsed: unknown = JSON.parse(criteriaRaw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { ok: false, error: 'Auto-award criteria must be a JSON object' };
    }
    return { ok: true, value: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, error: 'Invalid auto-award criteria JSON' };
  }
}
