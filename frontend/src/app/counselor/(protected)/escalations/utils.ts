import type { Escalation } from './types';

export const severityConfig = {
  critical: {
    color: 'bg-red-500/20 text-red-300 border-red-500/30',
    icon: 'bg-red-500',
    label: 'Critical',
  },
  high: {
    color: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
    icon: 'bg-orange-500',
    label: 'High',
  },
  med: {
    color: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
    icon: 'bg-yellow-500',
    label: 'Moderate',
  },
  low: {
    color: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    icon: 'bg-blue-500',
    label: 'Low',
  },
};

export const statusPriority: Record<Escalation['status'], number> = {
  new: 0,
  waiting: 1,
  in_progress: 2,
  closed: 3,
};

export const severityPriority: Record<Escalation['severity'], number> = {
  critical: 0,
  high: 1,
  med: 2,
  low: 3,
};

export const formatEscalationDate = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};
