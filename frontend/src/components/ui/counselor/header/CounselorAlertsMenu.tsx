"use client";

import React from 'react';
import Link from 'next/link';
import { FiBell } from 'react-icons/fi';
import { FOCUS_RING } from '@/components/ui/a11y';
import { useI18n } from '@/i18n/I18nProvider';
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
  const { t } = useI18n();
  const notificationsLabel = t('counselor.alerts.view_notifications', 'View notifications');
  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        className={`relative min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl p-2 text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none ${FOCUS_RING}`}
        aria-label={notificationsLabel}
        aria-expanded={isOpen}
        title={notificationsLabel}
      >
        <FiBell size={19} />
        <span className="sr-only">{notificationsLabel}</span>
        {notificationCount > 0 && (
          <span className="absolute top-1 right-1 min-w-4.5 h-4.5 px-1 bg-[#E88D72] text-[#000B1F] text-[10px] font-semibold tabular-nums rounded-full flex items-center justify-center">
            {notificationCount > 99 ? '99+' : notificationCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 sm:right-2 top-12 w-[min(21rem,calc(100vw-2rem))] rounded-2xl border border-white/10 bg-[#04112E] shadow-[0_24px_64px_-24px_rgba(0,0,0,0.75)] p-3.5 z-30">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">
              {t('counselor.alerts.title', 'Alerts')}
            </h3>
            <span className="text-xs text-slate-400 tabular-nums">{summaryText}</span>
            <button
              type="button"
              onClick={onClose}
              className={`min-h-8 rounded-lg px-2 text-xs text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.06] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] transition-colors duration-150 motion-reduce:transition-none ${FOCUS_RING}`}
            >
              {t('counselor.alerts.close', 'Close')}
            </button>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {isLoadingAlerts && alerts.length === 0 ? (
              <div className="text-xs text-slate-400 px-1 py-2">
                {t('counselor.alerts.loading', 'Loading alerts...')}
              </div>
            ) : null}
            {!isLoadingAlerts && alerts.length === 0 ? (
              <div className="text-xs text-slate-400 px-1 py-2">
                {t('counselor.alerts.empty', 'No alerts yet')}
              </div>
            ) : null}
            {alerts.map((alert) => (
              <button
                key={alert.id}
                type="button"
                onClick={() => onOpenAlert(alert)}
                className={`w-full text-left rounded-xl bg-[#021029]/80 border border-white/[0.06] [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/20 px-3 py-2.5 transition-[border-color,background-color] duration-150 motion-reduce:transition-none ${FOCUS_RING}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-medium text-[#F8FAFC]">{alert.title}</div>
                  <span className={`h-2 w-2 shrink-0 rounded-full ${severityDotClass[alert.severity]}`} />
                </div>
                <div className="text-xs text-slate-300 mt-0.5 leading-relaxed">{alert.message}</div>
                <div className="text-[11px] text-slate-400 tabular-nums mt-1">
                  {formatAlertTime(alert.created_at)}
                </div>
              </button>
            ))}
          </div>
          <div className="mt-3 pt-2.5 border-t border-white/10">
            <Link
              href="/counselor/escalations"
              onClick={onClose}
              className={`inline-block rounded text-xs font-medium text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFD770] transition-colors duration-150 motion-reduce:transition-none ${FOCUS_RING}`}
            >
              {t('counselor.alerts.open_queue', 'Open escalation queue')}
            </Link>
          </div>
        </div>
      )}
    </>
  );
});
