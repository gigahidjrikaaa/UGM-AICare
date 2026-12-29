import type { Escalation } from './types';

export const severityConfig = {
  critical: {
    color: 'bg-[#E88D72]/15 text-[#F7C6B6] border-[#E88D72]/40',
    icon: 'bg-[#E88D72]',
    label: 'Critical',
  },
  high: {
    color: 'bg-[#E88D72]/12 text-[#E88D72] border-[#E88D72]/30',
    icon: 'bg-[#E88D72]/80',
    label: 'High',
  },
  med: {
    color: 'bg-[#FFCA40]/12 text-[#FFCA40] border-[#FFCA40]/30',
    icon: 'bg-[#FFCA40]',
    label: 'Moderate',
  },
  low: {
    color: 'bg-[#8BB8E8]/12 text-[#8BB8E8] border-[#8BB8E8]/28',
    icon: 'bg-[#8BB8E8]',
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
