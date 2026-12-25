'use client';

import React from 'react';
import { FiAlertCircle, FiCheckCircle, FiClock, FiXCircle } from 'react-icons/fi';

const BADGE_CONFIG = {
  scheduled: { icon: FiClock, color: 'bg-blue-500/20 text-blue-400', label: 'Scheduled' },
  completed: { icon: FiCheckCircle, color: 'bg-green-500/20 text-green-400', label: 'Completed' },
  cancelled: { icon: FiXCircle, color: 'bg-red-500/20 text-red-400', label: 'Cancelled' },
  moved: { icon: FiAlertCircle, color: 'bg-yellow-500/20 text-yellow-400', label: 'Rescheduled' },
} as const;

export const AppointmentStatusBadge = React.memo(function AppointmentStatusBadge({
  status,
}: {
  status: string;
}) {
  const badge = BADGE_CONFIG[status as keyof typeof BADGE_CONFIG] || BADGE_CONFIG.scheduled;
  const Icon = badge.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${badge.color}`}
    >
      <Icon className="w-3 h-3" />
      {badge.label}
    </span>
  );
});
