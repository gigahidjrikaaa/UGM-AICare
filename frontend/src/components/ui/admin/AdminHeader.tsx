"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { FiMenu, FiSearch } from 'react-icons/fi';
import { usePathname, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useSSEEventHandler } from '@/contexts/AdminSSEContext';
import { useI18n } from '@/i18n/I18nProvider';
import { apiCall } from '@/utils/adminApi';
import { useProfilePicture } from '@/hooks/useProfilePicture';
import type { AlertData, IAReportGeneratedData, SLABreachData } from '@/types/sse';
import {
  createSSEAlertNotification,
  MAX_ALERTS,
  mergeAlerts,
  normalizeSeverity,
  type AlertNotification,
  type AlertsListResponse,
  type UnreadStatsResponse,
} from './header/alertUtils';
import { AdminAlertsPopover } from './header/AdminAlertsPopover';
import { AdminMobileNav, AdminProfileMenu } from './header/AdminProfileMenu';

export default function AdminHeader({ onMenuToggle }: { onMenuToggle?: () => void } = {}) {
  const { data: session } = useSession();
  const { src: profilePictureSrc } = useProfilePicture();
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const pathname = usePathname();
  const router = useRouter();

  const [alerts, setAlerts] = useState<AlertNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoadingAlerts, setIsLoadingAlerts] = useState(false);
  const [isLoadingCount, setIsLoadingCount] = useState(false);
  const [hasLoadedAlerts, setHasLoadedAlerts] = useState(false);

  const pendingSeenRef = useRef(new Set<string>());
  const alertsRef = useRef<AlertNotification[]>(alerts);
  const fetchAlertsRef = useRef<() => Promise<void>>(undefined);
  const fetchUnreadRef = useRef<() => Promise<void>>(undefined);
  const markSeenRef = useRef<(alert: AlertNotification) => Promise<void>>(undefined);

  const fetchUnreadStats = useCallback(async () => {
    setIsLoadingCount(true);
    try {
      const stats = await apiCall<UnreadStatsResponse>('/api/v1/admin/alerts/stats/unread');
      const serverUnread = Math.max(0, Number(stats.total_unread || 0));
      const localUnread = alertsRef.current.filter((alert) => !alert.is_seen).length;
      setUnreadCount(Math.max(serverUnread, localUnread));
    } catch (error) {
      console.error('Failed to fetch unread alert stats:', error);
    } finally {
      setIsLoadingCount(false);
    }
  }, []);

  const fetchAlerts = useCallback(async () => {
    setIsLoadingAlerts(true);
    try {
      const response = await apiCall<AlertsListResponse>(
        `/api/v1/admin/alerts?limit=${MAX_ALERTS}&offset=0`
      );
      const items: AlertNotification[] = response.alerts.map((alert) => ({
        id: alert.id,
        clientId: alert.id,
        alert_type: alert.alert_type,
        severity: normalizeSeverity(alert.severity),
        title: alert.title,
        message: alert.message,
        link: alert.link ?? null,
        created_at: alert.created_at,
        is_seen: alert.is_seen,
        source: 'api',
      }));

      const merged = mergeAlerts(items, alertsRef.current);
      const localUnread = merged.filter((alert) => !alert.is_seen).length;
      const serverUnread =
        typeof response.unread_count === 'number' ? response.unread_count : localUnread;

      setAlerts(merged);
      setUnreadCount(Math.max(serverUnread, localUnread));
      setHasLoadedAlerts(true);
    } catch (error) {
      console.error('Failed to fetch alerts:', error);
      toast.error(t('admin.header.load_alerts_error', 'Gagal memuat notifikasi'));
    } finally {
      setIsLoadingAlerts(false);
    }
  }, [t]);

  const markAlertSeen = useCallback(async (alert: AlertNotification) => {
    if (alert.is_seen) return;

    if (!alert.id) {
      setAlerts((prev) =>
        prev.map((item) => (item.clientId === alert.clientId ? { ...item, is_seen: true } : item))
      );
      setUnreadCount((count) => Math.max(0, count - 1));
      return;
    }

    if (pendingSeenRef.current.has(alert.id)) return;

    pendingSeenRef.current.add(alert.id);
    try {
      await apiCall(`/api/v1/admin/alerts/${alert.id}/seen`, { method: 'PUT' });
      setAlerts((prev) =>
        prev.map((item) => (item.id === alert.id ? { ...item, is_seen: true } : item))
      );
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (error) {
      console.error('Failed to mark alert as seen:', error);
      toast.error(t('admin.header.update_alert_error', 'Gagal memperbarui notifikasi'));
    } finally {
      pendingSeenRef.current.delete(alert.id);
    }
  }, [t]);

  useEffect(() => {
    fetchAlertsRef.current = fetchAlerts;
    fetchUnreadRef.current = fetchUnreadStats;
    markSeenRef.current = markAlertSeen;
  }, [fetchAlerts, fetchUnreadStats, markAlertSeen]);

  useEffect(() => {
    alertsRef.current = alerts;
  }, [alerts]);

  useEffect(() => {
    fetchUnreadStats();
    if (!hasLoadedAlerts) {
      fetchAlertsRef.current?.();
    }
    const interval = setInterval(() => {
      fetchUnreadRef.current?.();
    }, 45000);

    return () => {
      clearInterval(interval);
    };
  }, [fetchUnreadStats, hasLoadedAlerts]);

  const pushSSEAlert = useCallback((nextAlert: AlertNotification) => {
    const merged = mergeAlerts([nextAlert], alertsRef.current);
    setAlerts(merged);
    const localUnread = merged.filter((alert) => !alert.is_seen).length;
    setUnreadCount((count) => Math.max(count + 1, localUnread));
  }, []);

  useSSEEventHandler<AlertData>(
    'alert_created',
    useCallback(
      (data) => {
        pushSSEAlert(
          createSSEAlertNotification({
            ...data,
            defaultTitle: t('admin.header.alert_default_title', 'Notifikasi Sistem'),
            defaultMessage: t('admin.header.alert_default_msg', 'Notifikasi baru telah dibuat.'),
          })
        );
      },
      [pushSSEAlert, t]
    )
  );

  useSSEEventHandler<SLABreachData>(
    'sla_breach',
    useCallback(
      (data) => {
        pushSSEAlert(
          createSSEAlertNotification({
            ...data,
            defaultTitle: t('admin.header.sla_default_title', 'Pelanggaran SLA terdeteksi'),
            defaultMessage: t('admin.header.sla_default_msg', 'Sebuah kasus telah melewati batas SLA.'),
          })
        );
      },
      [pushSSEAlert, t]
    )
  );

  useSSEEventHandler<IAReportGeneratedData>(
    'ia_report_generated',
    useCallback(
      (data) => {
        pushSSEAlert(
          createSSEAlertNotification({
            ...data,
            defaultTitle: t('admin.header.ia_default_title', 'Laporan IA selesai dibuat'),
            defaultMessage: t('admin.header.ia_default_msg', 'Laporan wawasan baru siap ditinjau.'),
          })
        );
      },
      [pushSSEAlert, t]
    )
  );

  const submitSearch = useCallback(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    router.push(`/admin/cases?search=${encodeURIComponent(trimmed)}`);
    setSearchQuery('');
  }, [searchQuery, router]);

  const onSearchKeyDown: React.KeyboardEventHandler<HTMLInputElement> = useCallback(
    (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submitSearch();
      }
    },
    [submitSearch]
  );

  const handleRefreshAlerts = useCallback(() => {
    void fetchAlertsRef.current?.();
  }, []);

  const handleMarkSeen = useCallback((alert: AlertNotification) => {
    void markSeenRef.current?.(alert);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#021029]/95">
      <div className="flex h-16 items-center justify-between px-4 md:px-6">
        <div className="flex min-w-0 items-center">
          <button
            type="button"
            onClick={onMenuToggle}
            className="mr-3 flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] focus-visible:ring-offset-2 focus-visible:ring-offset-[#021029] md:hidden"
            aria-label={t('admin.header.toggle_menu', 'Buka atau tutup menu seluler')}
          >
            <FiMenu size={18} />
          </button>
          <div className="group relative hidden max-w-xs flex-1 items-center rounded-xl border border-white/12 bg-[#071A42]/90 px-3.5 py-2 transition-[border-color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 focus-within:border-[#FFCA40] focus-within:ring-2 focus-within:ring-[#FFCA40]/25 md:flex">
            <FiSearch className="mr-2.5 shrink-0 text-white/40 transition-colors duration-150 group-focus-within:text-[#FFCA40]" size={15} />
            <input
              type="text"
              placeholder={t('admin.header.search_placeholder', 'Cari kasus…')}
              aria-label={t('admin.header.search_aria', 'Cari kasus')}
              className="w-full border-none bg-transparent text-sm text-[#F8FAFC] outline-none placeholder:text-white/40"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={onSearchKeyDown}
            />
            <button
              type="button"
              onClick={submitSearch}
              className="ml-2 shrink-0 rounded-lg border border-[#FFCA40]/30 bg-[#FFCA40]/12 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#FFCA40] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFCA40]/20 active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
            >
              {t('admin.header.go', 'Cari')}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2.5 md:gap-4">
          <AdminAlertsPopover
            alerts={alerts}
            unreadCount={unreadCount}
            isLoadingAlerts={isLoadingAlerts}
            isLoadingCount={isLoadingCount}
            hasLoadedAlerts={hasLoadedAlerts}
            onRefresh={handleRefreshAlerts}
            onMarkSeen={handleMarkSeen}
          />
          <AdminProfileMenu
            userName={session?.user?.name}
            userEmail={session?.user?.email}
            profilePictureSrc={profilePictureSrc}
          />
        </div>
      </div>
      <AdminMobileNav pathname={pathname} />
    </header>
  );
}
