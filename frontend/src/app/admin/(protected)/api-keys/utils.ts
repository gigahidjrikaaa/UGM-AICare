import type { KeySnapshot } from '@/types/admin/apiKeys';

/** Human-readable relative time (e.g. "3 min ago"). */
export function timeAgo(isoString: string | null): string {
  if (!isoString) return 'Never';
  const diff = (Date.now() - new Date(isoString).getTime()) / 1000;
  if (diff < 60) return `${Math.round(diff)}s ago`;
  if (diff < 3600) return `${Math.round(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.round(diff / 3600)}h ago`;
  return `${Math.round(diff / 86400)}d ago`;
}

export function timeAgoFromEpoch(epochSeconds: number | null): string {
  if (!epochSeconds) return 'Never';
  return timeAgo(new Date(epochSeconds * 1000).toISOString());
}

export function formatChatModelLabel(model: string): string {
  const lower = model.toLowerCase();
  if (lower === 'gemini:auto') return 'Gemini (Auto Routing)';
  if (lower === 'gemini-3.1-flash-lite-preview') return 'Gemini 3.1 Flash-Lite (Preview)';
  if (lower === 'glm-4.7') return 'Z.AI GLM-4.7 (Direct Coding Plan)';
  if (lower === 'glm-4.7-flash') return 'Z.AI GLM-4.7 Flash (Direct Coding Plan)';
  if (lower === 'z-ai/glm-4.7') return 'Z.AI GLM-4.7 (OpenRouter)';
  if (lower === 'z-ai/glm-4.7-flash') return 'Z.AI GLM-4.7 Flash (OpenRouter)';
  return model;
}

/** Format uptime seconds to human-readable string. */
export function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

/** Determine health level for a key based on rate-limit and error data. */
export function keyHealth(key: KeySnapshot): 'healthy' | 'warning' | 'critical' {
  if (key.is_on_cooldown) return 'critical';
  if (key.rate_limited_hits > 0 && key.errors_last_hour > 2) return 'critical';
  if (key.rate_limited_hits > 0 || key.errors_last_hour > 0) return 'warning';
  return 'healthy';
}

export const healthColors = {
  healthy: 'border-emerald-500/40 bg-emerald-500/10',
  warning: 'border-yellow-500/40 bg-yellow-500/10',
  critical: 'border-red-500/40 bg-red-500/10',
};

export const healthDot = {
  healthy: 'bg-emerald-400',
  warning: 'bg-yellow-400',
  critical: 'bg-red-400',
};
