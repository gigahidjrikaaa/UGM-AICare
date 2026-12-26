"use client";

import { useCounselorAlerts } from '@/contexts/CounselorAlertsContext';
import { useI18n } from '@/i18n/I18nProvider';
import { useSession } from 'next-auth/react';
import { FiMenu, FiSearch } from 'react-icons/fi';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  addSourceToCasesHref,
  counselorApiCall,
  MAX_COUNSELOR_ALERTS,
  type CounselorAlertItem,
  type CounselorAlertsListResponse,
  type CounselorUnreadStatsResponse,
} from './header/alertUtils';
import { CounselorAlertsMenu } from './header/CounselorAlertsMenu';
import { CounselorProfileMenu } from './header/CounselorProfileMenu';

export default function CounselorHeader({ onMenuToggle }: { onMenuToggle?: () => void } = {}) {
  const { data: session } = useSession();
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const accessToken = (session as { accessToken?: string } | null)?.accessToken;

  const [searchQuery, setSearchQuery] = useState('');
  const [notificationCount, setNotificationCount] = useState(0);
  const { refetchSignal } = useCounselorAlerts();
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [counselorAlerts, setCounselorAlerts] = useState<CounselorAlertItem[]>([]);
  const [isLoadingAlerts, setIsLoadingAlerts] = useState(false);
  const pendingSeenRef = useRef(new Set<string>());
  const isAlertsOpenRef = useRef(isAlertsOpen);

  useEffect(() => {
    isAlertsOpenRef.current = isAlertsOpen;
  }, [isAlertsOpen]);

  const closeMenus = useCallback(() => {
    setIsAlertsOpen(false);
    setIsProfileOpen(false);
  }, []);

  const fetchUnreadStats = useCallback(async () => {
    try {
      const stats = await counselorApiCall<CounselorUnreadStatsResponse>(
        '/api/v1/counselor/alerts/stats/unread',
        accessToken
      );
      setNotificationCount(Math.max(0, Number(stats.total_unread || 0)));
    } catch (error) {
      console.error('Failed to fetch counselor alert stats:', error);
    }
  }, [accessToken]);

  const fetchAlerts = useCallback(async () => {
    setIsLoadingAlerts(true);
    try {
      const response = await counselorApiCall<CounselorAlertsListResponse>(
        `/api/v1/counselor/alerts?limit=${MAX_COUNSELOR_ALERTS}&offset=0`,
        accessToken
      );

      const mapped: CounselorAlertItem[] = response.alerts.map((alert) => ({
        id: alert.id,
        alert_type: alert.alert_type,
        severity: alert.severity,
        title: alert.title,
        message: alert.message,
        href: alert.link ?? '/counselor/cases?source=header',
        created_at: alert.created_at,
        is_seen: alert.is_seen,
      }));

      setCounselorAlerts(mapped);
      setNotificationCount(
        Math.max(response.unread_count, mapped.filter((item) => !item.is_seen).length)
      );
    } catch (error) {
      console.error('Failed to fetch counselor alerts:', error);
    } finally {
      setIsLoadingAlerts(false);
    }
  }, [accessToken]);

  const markAlertSeen = useCallback(
    async (alert: CounselorAlertItem) => {
      if (alert.is_seen || pendingSeenRef.current.has(alert.id)) {
        return;
      }

      pendingSeenRef.current.add(alert.id);
      try {
        await counselorApiCall(`/api/v1/counselor/alerts/${alert.id}/seen`, accessToken, {
          method: 'PUT',
        });
        setCounselorAlerts((prev) =>
          prev.map((item) => (item.id === alert.id ? { ...item, is_seen: true } : item))
        );
        setNotificationCount((count) => Math.max(0, count - 1));
      } catch (error) {
        console.error('Failed to mark counselor alert as seen:', error);
      } finally {
        pendingSeenRef.current.delete(alert.id);
      }
    },
    [accessToken]
  );

  const handleAlertOpen = useCallback(
    (alert: CounselorAlertItem) => {
      void (async () => {
        await markAlertSeen(alert);
        closeMenus();
        router.push(addSourceToCasesHref(alert.href, 'header'));
      })();
    },
    [closeMenus, markAlertSeen, router]
  );

  // SSE push: refetch instantly when a counselor_alert event arrives.
  useEffect(() => {
    if (refetchSignal > 0) {
      void fetchUnreadStats();
      if (isAlertsOpenRef.current) {
        void fetchAlerts();
      }
    }
  }, [refetchSignal, fetchAlerts, fetchUnreadStats]);

  useEffect(() => {
    void fetchUnreadStats();

    const refreshIfVisible = () => {
      if (document.visibilityState !== 'visible') return;
      void fetchUnreadStats();
      if (isAlertsOpenRef.current) {
        void fetchAlerts();
      }
    };

    const interval = setInterval(refreshIfVisible, 30000);
    document.addEventListener('visibilitychange', refreshIfVisible);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [fetchAlerts, fetchUnreadStats]);

  const counselorAlertsSummary = useMemo(() => {
    if (isLoadingAlerts && counselorAlerts.length === 0) {
      return t('counselor.header.alerts_loading', 'Memuat notifikasi...');
    }
    if (counselorAlerts.length === 0) {
      return t('counselor.header.alerts_empty', 'Belum ada notifikasi');
    }
    return t('counselor.header.alerts_unread', '{count} belum dibaca').replace(
      '{count}',
      String(notificationCount),
    );
  }, [counselorAlerts.length, isLoadingAlerts, notificationCount, t]);

  const submitSearch = useCallback(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    const params = new URLSearchParams({
      search: trimmed,
      status: 'all',
      source: 'header',
    });
    router.push(`/counselor/cases?${params.toString()}`);
  }, [router, searchQuery]);

  const onSearchKeyDown: React.KeyboardEventHandler<HTMLInputElement> = useCallback(
    (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submitSearch();
      }
    },
    [submitSearch]
  );

  const toggleAlerts = useCallback(() => {
    setIsAlertsOpen((prev) => {
      const nextOpen = !prev;
      if (nextOpen) {
        void fetchAlerts();
      }
      return nextOpen;
    });
    setIsProfileOpen(false);
  }, [fetchAlerts]);

  const toggleProfile = useCallback(() => {
    setIsProfileOpen((open) => !open);
    setIsAlertsOpen(false);
  }, []);

  return (
    <header className="h-16 bg-white/5 backdrop-blur-sm border-b border-white/10 px-4 md:px-6 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-4 min-w-0">
        <button
          type="button"
          onClick={onMenuToggle}
          className="md:hidden min-h-11 min-w-11 inline-flex items-center justify-center text-white/80 hover:text-white rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] focus-visible:ring-offset-2 focus-visible:ring-offset-[#001D58]"
          aria-label={t('counselor.header.open_menu', 'Buka menu samping')}
          title={t('counselor.header.open_menu', 'Buka menu samping')}
        >
          <FiMenu size={24} />
          <span className="sr-only">{t('counselor.header.open_menu', 'Buka menu samping')}</span>
        </button>
        <div className="hidden lg:block">
          <h1 className="text-sm font-medium text-white/60">
            {t('counselor.header.welcome_back', 'Selamat datang kembali,')}
          </h1>
          <p className="text-lg font-semibold text-white">
            {session?.user?.name || t('counselor.header.default_name', 'Konselor')}
          </p>
        </div>

        <div className="relative hidden md:flex items-center w-72 lg:w-96">
          <FiSearch className="absolute left-3 text-white/50" size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            onKeyDown={onSearchKeyDown}
            placeholder={t('counselor.header.search_placeholder', 'Cari kasus...')}
            aria-label={t('counselor.header.search_aria', 'Cari kasus')}
            className="w-full bg-white/10 border border-white/15 rounded-lg pl-9 pr-14 py-2 text-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/40 focus:border-[#FFCA40]/40"
          />
          <button
            type="button"
            onClick={submitSearch}
            className="absolute right-2 rounded-md px-2 py-1 text-xs bg-[#FFCA40]/20 text-[#FFCA40] hover:bg-[#FFCA40]/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
          >
            {t('counselor.header.go', 'Cari')}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3 relative">
        <CounselorAlertsMenu
          isOpen={isAlertsOpen}
          notificationCount={notificationCount}
          alerts={counselorAlerts}
          isLoadingAlerts={isLoadingAlerts}
          summaryText={counselorAlertsSummary}
          onToggle={toggleAlerts}
          onClose={closeMenus}
          onOpenAlert={handleAlertOpen}
        />

        <CounselorProfileMenu
          isOpen={isProfileOpen}
          userName={session?.user?.name}
          userEmail={session?.user?.email}
          onToggle={toggleProfile}
          onClose={closeMenus}
        />
      </div>

      {(isAlertsOpen || isProfileOpen) && (
        <button
          type="button"
          aria-label={t('counselor.header.dismiss_overlays', 'Tutup menu')}
          className="fixed inset-0 z-20 cursor-default"
          onClick={closeMenus}
        />
      )}

      <div className="md:hidden sr-only">
        {t('counselor.header.current_route', 'Rute saat ini: {route}').replace('{route}', pathname)}
      </div>
    </header>
  );
}
