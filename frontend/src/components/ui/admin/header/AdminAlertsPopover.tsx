"use client";

import React, { Fragment } from 'react';
import Link from 'next/link';
import { FiBell } from 'react-icons/fi';
import { Popover, Transition } from '@headlessui/react';
import {
  formatAlertTime,
  formatAlertType,
  severityStyles,
  type AlertNotification,
} from './alertUtils';

interface AdminAlertsPopoverProps {
  alerts: AlertNotification[];
  unreadCount: number;
  isLoadingAlerts: boolean;
  isLoadingCount: boolean;
  hasLoadedAlerts: boolean;
  onRefresh: () => void;
  onMarkSeen: (alert: AlertNotification) => void;
}

const AlertRowContent = React.memo(function AlertRowContent({
  alert,
}: {
  alert: AlertNotification;
}) {
  const severity = severityStyles[alert.severity];
  return (
    <div
      className={`px-5 py-3.5 transition-colors duration-150 motion-reduce:transition-none ${
        alert.is_seen
          ? '[@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.03]'
          : 'bg-white/[0.03] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.06]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${severity.dot}`} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-400">
              <span className={severity.text}>{severity.label}</span>
              <span className="h-0.5 w-0.5 rounded-full bg-white/25" />
              <span className="normal-case tracking-normal">
                {formatAlertType(alert.alert_type)}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-sm text-[#F8FAFC]">{alert.title}</p>
            <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">{alert.message}</p>
          </div>
        </div>
        <span className="whitespace-nowrap text-[10px] tabular-nums text-slate-400">
          {formatAlertTime(alert.created_at)}
        </span>
      </div>
    </div>
  );
});

export const AdminAlertsPopover = React.memo(function AdminAlertsPopover({
  alerts,
  unreadCount,
  isLoadingAlerts,
  isLoadingCount,
  hasLoadedAlerts,
  onRefresh,
  onMarkSeen,
}: AdminAlertsPopoverProps) {
  return (
    <Popover className="relative">
      {({ open }) => (
        <>
          <Popover.Button
            onClick={() => {
              if (!isLoadingAlerts) {
                onRefresh();
              }
            }}
            className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] ${
              open
                ? 'bg-white/[0.08] text-[#F8FAFC]'
                : 'text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC]'
            }`}
            aria-label="Notifications"
          >
            <FiBell size={18} />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full border border-[#021029] bg-[#E88D72] px-1 text-[10px] font-semibold tabular-nums text-[#000B1F]">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Popover.Button>
          <Transition
            as={Fragment}
            enter="transition duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
            enterFrom="transform opacity-0 scale-98 translate-y-1"
            enterTo="transform opacity-100 scale-100 translate-y-0"
            leave="transition duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
            leaveFrom="transform opacity-100 scale-100"
            leaveTo="transform opacity-0 scale-98"
          >
            <Popover.Panel className="absolute right-0 mt-3 w-90 origin-top-right overflow-hidden rounded-2xl border border-white/10 bg-[#04112E] shadow-[0_24px_64px_-24px_rgba(0,0,0,0.75)] focus:outline-none">
              <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-3.5">
                <div>
                  <p className="text-sm font-semibold tracking-tight text-[#F8FAFC]">Alerts</p>
                  <p className="mt-0.5 text-xs tabular-nums text-slate-400">
                    {unreadCount} unread
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isLoadingAlerts || isLoadingCount
                        ? 'animate-pulse motion-reduce:animate-none bg-[#FFCA40]'
                        : 'bg-[#6EC4A7]'
                    }`}
                  />
                  {isLoadingAlerts || isLoadingCount ? 'Updating' : 'Live'}
                </div>
              </div>
              <div className="max-h-90 overflow-y-auto">
                {isLoadingAlerts && !hasLoadedAlerts ? (
                  <div className="space-y-2 p-4">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="h-16 animate-pulse motion-reduce:animate-none rounded-xl bg-white/[0.04]" />
                    ))}
                  </div>
                ) : alerts.length === 0 ? (
                  <div className="px-5 py-9 text-center">
                    <p className="text-sm text-slate-200">No alerts yet</p>
                    <p className="mt-1 text-xs text-slate-400">
                      New notifications will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/10">
                    {alerts.map((alert) => {
                      const resolvedLink = !alert.link
                        ? null
                        : alert.link.includes('/admin/insights/reports/')
                          ? '/admin/insights'
                          : alert.link;

                      if (resolvedLink) {
                        return (
                          <Link
                            key={alert.clientId}
                            href={resolvedLink}
                            onClick={() => onMarkSeen(alert)}
                            className="block"
                          >
                            <AlertRowContent alert={alert} />
                          </Link>
                        );
                      }

                      return (
                        <button
                          key={alert.clientId}
                          type="button"
                          onClick={() => onMarkSeen(alert)}
                          className="w-full text-left"
                        >
                          <AlertRowContent alert={alert} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-white/10 bg-[#021029]/80 px-5 py-2.5">
                <button
                  onClick={onRefresh}
                  className="text-xs font-medium text-slate-300 transition-colors duration-150 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] rounded"
                  type="button"
                >
                  Refresh
                </button>
                <Link
                  href="/admin/cases"
                  className="text-xs font-medium text-[#FFCA40] transition-colors duration-150 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFD770] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] rounded"
                >
                  Open cases
                </Link>
              </div>
            </Popover.Panel>
          </Transition>
        </>
      )}
    </Popover>
  );
});
