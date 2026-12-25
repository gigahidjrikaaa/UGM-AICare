import { formatDistanceToNow } from 'date-fns';
import type { AlertSeverity } from '@/types/sse';

export type AlertNotification = {
  id?: string;
  clientId: string;
  alert_type: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  link?: string | null;
  created_at: string;
  is_seen: boolean;
  source: 'api' | 'sse';
};

export type AlertsListResponse = {
  alerts: Array<{
    id: string;
    alert_type: string;
    severity: AlertSeverity;
    title: string;
    message: string;
    link?: string | null;
    created_at: string;
    is_seen: boolean;
  }>;
  total: number;
  unread_count: number;
  limit: number;
  offset: number;
};

export type UnreadStatsResponse = {
  total_unread: number;
  critical_unread: number;
  high_unread: number;
  requires_attention: number;
};

export const MAX_ALERTS = 10;

export const severityStyles: Record<
  AlertSeverity,
  { label: string; dot: string; text: string; bg: string; border: string }
> = {
  critical: {
    label: 'Critical',
    dot: 'bg-red-400',
    text: 'text-red-300',
    bg: 'bg-red-500/10',
    border: 'ring-red-500/20',
  },
  high: {
    label: 'High',
    dot: 'bg-orange-400',
    text: 'text-orange-300',
    bg: 'bg-orange-500/10',
    border: 'ring-orange-500/20',
  },
  medium: {
    label: 'Medium',
    dot: 'bg-amber-400',
    text: 'text-amber-300',
    bg: 'bg-amber-400/10',
    border: 'ring-amber-400/20',
  },
  low: {
    label: 'Low',
    dot: 'bg-emerald-400',
    text: 'text-emerald-300',
    bg: 'bg-emerald-500/10',
    border: 'ring-emerald-500/20',
  },
  info: {
    label: 'Info',
    dot: 'bg-sky-400',
    text: 'text-sky-300',
    bg: 'bg-sky-500/10',
    border: 'ring-sky-500/20',
  },
};

export const normalizeSeverity = (value?: string): AlertSeverity => {
  if (
    value === 'critical' ||
    value === 'high' ||
    value === 'medium' ||
    value === 'low' ||
    value === 'info'
  ) {
    return value;
  }
  return 'info';
};

export const formatAlertType = (value: string) => {
  if (!value) return 'Alert';
  return value
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

export const formatAlertTime = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Just now';
  }
  return formatDistanceToNow(date, { addSuffix: true });
};

const alertTimeValue = (value: string) => {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
};

export const mergeAlerts = (
  primary: AlertNotification[],
  secondary: AlertNotification[]
) => {
  const seen = new Set<string>();
  const merged: AlertNotification[] = [];
  [...primary, ...secondary].forEach((alert) => {
    const key = alert.id ? `id:${alert.id}` : `client:${alert.clientId}`;
    if (seen.has(key)) return;
    seen.add(key);
    merged.push(alert);
  });
  return merged
    .sort((a, b) => alertTimeValue(b.created_at) - alertTimeValue(a.created_at))
    .slice(0, MAX_ALERTS);
};

export function createSSEAlertNotification(params: {
  alert_type: string;
  severity?: string;
  title?: string;
  message?: string;
  link?: string | null;
  timestamp?: string;
  defaultTitle: string;
  defaultMessage: string;
}): AlertNotification {
  return {
    clientId: `sse-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    alert_type: params.alert_type,
    severity: normalizeSeverity(params.severity),
    title: params.title || params.defaultTitle,
    message: params.message || params.defaultMessage,
    link: params.link ?? null,
    created_at: params.timestamp || new Date().toISOString(),
    is_seen: false,
    source: 'sse',
  };
}
