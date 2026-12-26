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
      className={`px-5 py-3.5 transition-colors duration-500 ${
        alert.is_seen ? 'hover:bg-white/[0.03]' : 'bg-white/[0.04] hover:bg-white/[0.07]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${severity.dot}`} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.15em] text-white/35">
              <span className={severity.text}>{severity.label}</span>
              <span className="h-0.5 w-0.5 rounded-full bg-white/25" />
              <span className="normal-case tracking-normal">
                {formatAlertType(alert.alert_type)}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-sm text-white">{alert.title}</p>
            <p className="mt-0.5 line-clamp-2 text-xs text-white/45">{alert.message}</p>
          </div>
        </div>
        <span className="whitespace-nowrap text-[10px] tabular-nums text-white/35">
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
            className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-[color,background-color,transform] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.94] ${
              open
                ? 'bg-white/[0.1] text-white'
                : 'text-white/75 hover:bg-white/[0.07] hover:text-white'
            }`}
            aria-label="Notifications"
          >
            <FiBell size={17} />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full border border-[#000c24] bg-red-500 px-1 text-[10px] font-semibold text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Popover.Button>
          <Transition
            as={Fragment}
            enter="transition duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
            enterFrom="transform opacity-0 scale-95 translate-y-1"
            enterTo="transform opacity-100 scale-100 translate-y-0"
            leave="transition duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]"
            leaveFrom="transform opacity-100 scale-100"
            leaveTo="transform opacity-0 scale-97"
          >
            <Popover.Panel className="absolute right-0 mt-3 w-90 origin-top-right overflow-hidden rounded-[1.5rem] bg-[#020b22]/95 shadow-[0_20px_70px_-16px_rgba(0,0,0,0.65)] ring-1 ring-white/12 focus:outline-none">
              <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-5 py-3.5">
                <div>
                  <p className="text-sm font-semibold tracking-tight text-white">Alerts</p>
                  <p className="mt-0.5 text-xs tabular-nums text-white/45">
                    {unreadCount} unread
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-white/50">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isLoadingAlerts || isLoadingCount
                        ? 'animate-pulse bg-amber-400'
                        : 'bg-emerald-400'
                    }`}
                  />
                  {isLoadingAlerts || isLoadingCount ? 'Updating' : 'Live'}
                </div>
              </div>
              <div className="max-h-90 overflow-y-auto">
                {isLoadingAlerts && !hasLoadedAlerts ? (
                  <div className="space-y-2 p-4">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="h-16 animate-pulse rounded-2xl bg-white/[0.04]" />
                    ))}
                  </div>
                ) : alerts.length === 0 ? (
                  <div className="px-5 py-9 text-center">
                    <p className="text-sm text-white/65">No alerts yet</p>
                    <p className="mt-1 text-xs text-white/35">
                      New notifications will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/[0.05]">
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
              <div className="flex items-center justify-between border-t border-white/[0.06] bg-white/[0.03] px-5 py-2.5">
                <button
                  onClick={onRefresh}
                  className="text-xs font-medium text-white/60 transition-colors duration-500 hover:text-white"
                  type="button"
                >
                  Refresh
                </button>
                <Link
                  href="/admin/cases"
                  className="text-xs font-medium text-[#FFCA40]/80 transition-colors duration-500 hover:text-[#FFCA40]"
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
