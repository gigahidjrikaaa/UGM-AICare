"use client";

import React from 'react';
import Link from 'next/link';
import { FiBell } from 'react-icons/fi';
import { FOCUS_RING } from '@/components/ui/a11y';
import {
  formatAlertTime,
  severityDotClass,
  type CounselorAlertItem,
} from './alertUtils';

interface CounselorAlertsMenuProps {
  isOpen: boolean;
  notificationCount: number;
  alerts: CounselorAlertItem[];
  isLoadingAlerts: boolean;
  summaryText: string;
  onToggle: () => void;
  onClose: () => void;
  onOpenAlert: (alert: CounselorAlertItem) => void;
}

export const CounselorAlertsMenu = React.memo(function CounselorAlertsMenu({
  isOpen,
  notificationCount,
  alerts,
  isLoadingAlerts,
  summaryText,
  onToggle,
  onClose,
  onOpenAlert,
}: CounselorAlertsMenuProps) {
  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        className={`relative min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg p-2 text-white/70 hover:text-white transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
        aria-label="View notifications"
        aria-expanded={isOpen}
        title="View notifications"
      >
        <FiBell size={20} />
        <span className="sr-only">View notifications</span>
        {notificationCount > 0 && (
          <span className="absolute top-0 right-0 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
            {notificationCount > 99 ? '99+' : notificationCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 sm:right-2 top-12 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-white/10 bg-[#00153f] shadow-2xl p-3 z-30">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-white">Alerts</h3>
            <span className="text-xs text-white/60">{summaryText}</span>
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-white/60 hover:text-white"
            >
              Close
            </button>
          </div>
          <div className="space-y-2">
            {isLoadingAlerts && alerts.length === 0 ? (
              <div className="text-xs text-white/60 px-1 py-2">Loading alerts...</div>
            ) : null}
            {!isLoadingAlerts && alerts.length === 0 ? (
              <div className="text-xs text-white/60 px-1 py-2">No alerts yet</div>
            ) : null}
            {alerts.map((alert) => (
              <button
                key={alert.id}
                type="button"
                onClick={() => onOpenAlert(alert)}
                className="w-full text-left rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-2 transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-medium text-white">{alert.title}</div>
                  <span className={`h-2 w-2 rounded-full ${severityDotClass[alert.severity]}`} />
                </div>
                <div className="text-xs text-white/60 mt-0.5">{alert.message}</div>
                <div className="text-[11px] text-white/45 mt-1">
                  {formatAlertTime(alert.created_at)}
                </div>
              </button>
            ))}
          </div>
          <div className="mt-3 pt-2 border-t border-white/10">
            <Link
              href="/counselor/escalations"
              onClick={onClose}
              className="text-xs text-[#FFCA40] hover:text-[#FFD55C]"
            >
              Open escalation queue
            </Link>
          </div>
        </div>
      )}
    </>
  );
});
