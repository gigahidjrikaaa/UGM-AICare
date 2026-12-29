export type CounselorAlertItem = {
  id: string;
  alert_type: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  title: string;
  message: string;
  href: string;
  created_at: string;
  is_seen: boolean;
};

export type CounselorAlertsListResponse = {
  alerts: Array<{
    id: string;
    alert_type: string;
    severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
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

export type CounselorUnreadStatsResponse = {
  total_unread: number;
  critical_unread: number;
  high_unread: number;
  requires_attention: number;
};

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
export const MAX_COUNSELOR_ALERTS = 10;
const RELATIVE_TIME_FORMATTER = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export const severityDotClass: Record<CounselorAlertItem['severity'], string> = {
  critical: 'bg-[#E88D72]',
  high: 'bg-[#E88D72]/80',
  medium: 'bg-[#FFCA40]',
  low: 'bg-[#6EC4A7]',
  info: 'bg-[#8BB8E8]',
};

export const formatAlertTime = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Just now';
  }

  const diffInSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  const absSeconds = Math.abs(diffInSeconds);

  if (absSeconds < 60) {
    return RELATIVE_TIME_FORMATTER.format(diffInSeconds, 'second');
  }
  if (absSeconds < 3600) {
    return RELATIVE_TIME_FORMATTER.format(Math.round(diffInSeconds / 60), 'minute');
  }
  if (absSeconds < 86400) {
    return RELATIVE_TIME_FORMATTER.format(Math.round(diffInSeconds / 3600), 'hour');
  }
  return RELATIVE_TIME_FORMATTER.format(Math.round(diffInSeconds / 86400), 'day');
};

export async function counselorApiCall<T>(
  path: string,
  accessToken?: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...((options.headers as Record<string, string>) ?? {}),
  };

  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export function addSourceToCasesHref(href: string, source: string): string {
  if (!href.startsWith('/counselor/cases')) {
    return href;
  }

  const [pathAndQuery, hashPart = ''] = href.split('#');
  const [path, rawQuery = ''] = pathAndQuery.split('?');
  const params = new URLSearchParams(rawQuery);
  if (!params.get('source')) {
    params.set('source', source);
  }

  const queryString = params.toString();
  return `${path}${queryString ? `?${queryString}` : ''}${hashPart ? `#${hashPart}` : ''}`;
}
