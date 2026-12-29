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
    dot: 'bg-[#E88D72]',
    text: 'text-[#F7C6B6]',
    bg: 'bg-[#E88D72]/15',
    border: 'border-[#E88D72]/35',
  },
  high: {
    label: 'High',
    dot: 'bg-[#E88D72]/80',
    text: 'text-[#E88D72]',
    bg: 'bg-[#E88D72]/13',
    border: 'border-[#E88D72]/30',
  },
  medium: {
    label: 'Medium',
    dot: 'bg-[#FFCA40]',
    text: 'text-[#FFCA40]',
    bg: 'bg-[#FFCA40]/12',
    border: 'border-[#FFCA40]/30',
  },
  low: {
    label: 'Low',
    dot: 'bg-[#6EC4A7]',
    text: 'text-[#6EC4A7]',
    bg: 'bg-[#6EC4A7]/12',
    border: 'border-[#6EC4A7]/30',
  },
  info: {
    label: 'Info',
    dot: 'bg-[#8BB8E8]',
    text: 'text-[#8BB8E8]',
    bg: 'bg-[#8BB8E8]/12',
    border: 'border-[#8BB8E8]/28',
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
