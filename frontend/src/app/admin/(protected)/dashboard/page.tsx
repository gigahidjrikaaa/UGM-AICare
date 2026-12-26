'use client';

import { useMemo, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { InsightsCampaignModal } from '@/components/admin/campaigns';
import { AlertsFeed } from '@/components/admin/dashboard/AlertsFeed';
import { GenerateReportModal } from '@/components/admin/dashboard/GenerateReportModal';
import { InsightsPanelCard } from '@/components/admin/dashboard/InsightsPanelCard';
import { InteractiveMetricsCharts } from '@/components/admin/dashboard/InteractiveMetricsCharts';
import { KPICard } from '@/components/admin/dashboard/KPICard';
import { MicroTrendsGrid } from '@/components/admin/dashboard/MicroTrendsGrid';
import { OnDutyCounselorsPanel } from '@/components/admin/dashboard/OnDutyCounselorsPanel';
import { Toast } from '@/components/admin/dashboard/Toast';
import {
  AmbientLayer,
  Bezel,
  Reveal,
  ZoneLabel,
} from '@/components/admin/dashboard/primitives';
import type { TimeRange } from '@/types/admin/dashboard';
import { DashboardHeader } from './components/DashboardHeader';
import {
  buildCriticalStatusCards,
  DashboardErrorView,
  DashboardLoadingView,
} from './components/DashboardStateViews';
import { useAdminDashboardData } from './hooks/useAdminDashboardData';

export default function AdminDashboardPage() {
  const { t } = useI18n();
  const [timeRange, setTimeRange] = useState<TimeRange>(7);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showInsightsCampaignModal, setShowInsightsCampaignModal] = useState(false);

  const {
    overview,
    trends,
    activeUsers,
    loading,
    error,
    refreshing,
    lastRefreshed,
    toast,
    setToast,
    loadDashboard,
    handleGenerateReport,
    triggerSilentRefresh,
  } = useAdminDashboardData(timeRange);

  const kpis = overview?.kpis;

  const criticalCards = useMemo(() => {
    if (!kpis) return [];
    return buildCriticalStatusCards(kpis);
  }, [kpis]);

  const hasCriticalIssues = kpis
    ? kpis.active_critical_cases > 0 || kpis.sla_breach_count > 0
    : false;

  if (loading) {
    return <DashboardLoadingView />;
  }

  if (error) {
    return <DashboardErrorView error={error} onRetry={() => void loadDashboard()} />;
  }

  if (!overview || !kpis) {
    return <div className="p-6 text-white/70">{t('admin.dashboard.no_data')}</div>;
  }

  const { insights, alerts } = overview;

  return (
    <div className="relative min-h-[100dvh] space-y-10 px-4 py-8 md:px-6 md:py-10 lg:px-8 lg:py-12">
      <AmbientLayer />

      <DashboardHeader
        lastRefreshed={lastRefreshed}
        refreshing={refreshing}
        timeRange={timeRange}
        onGenerateReport={() => setShowGenerateModal(true)}
        onRefresh={() => void loadDashboard(true)}
        onTimeRangeChange={setTimeRange}
      />

      <Reveal index={1} className="space-y-4">
        <ZoneLabel>{t('admin.dashboard.zone_attention')}</ZoneLabel>
        <Bezel
          shellClassName={
            hasCriticalIssues ? 'ring-red-500/25 bg-red-500/[0.05]' : ''
          }
        >
          <section
            aria-label="Critical status and live alerts"
            className="grid grid-cols-1 gap-4 p-4 xl:grid-cols-12"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-5 xl:grid-cols-1">
              {criticalCards.map((item) => (
                <KPICard
                  key={item.title}
                  title={item.title}
                  value={item.value}
                  subtitle={item.subtitle}
                  trend={item.trend}
                  icon={item.icon}
                  severity={item.severity}
                />
              ))}
            </div>
            <div className="xl:col-span-7">
              <AlertsFeed alerts={alerts} maxItems={5} />
            </div>
          </section>
        </Bezel>
      </Reveal>

      <Reveal index={2} className="space-y-4">
        <ZoneLabel>{t('admin.dashboard.zone_health')}</ZoneLabel>
        <MicroTrendsGrid
          trends={trends}
          sentimentValue={kpis.overall_sentiment}
          avgResolutionHours={kpis.avg_case_resolution_time}
          activeUsers={activeUsers}
        />
      </Reveal>

      <Reveal index={4} className="space-y-4">
        <ZoneLabel>{t('admin.dashboard.zone_operations')}</ZoneLabel>
        <section
          className="grid grid-cols-1 gap-6 xl:grid-cols-12"
          aria-label="Operations and AI intelligence"
        >
          <div className="xl:col-span-7">
            <OnDutyCounselorsPanel />
          </div>
          <div className="xl:col-span-5">
            <InsightsPanelCard
              insights={insights}
              onGenerateReport={() => setShowGenerateModal(true)}
              onGenerateCampaign={() => setShowInsightsCampaignModal(true)}
            />
          </div>
        </section>
      </Reveal>

      <details className="rounded-xl border border-white/10 px-4">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-[#FFCA40]">
          {t('admin.dashboard.historical_trends')}
        </summary>
        <div className="pb-4">
          <InteractiveMetricsCharts overview={overview} trends={trends} />
        </div>
      </details>

      <GenerateReportModal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        onGenerate={handleGenerateReport}
      />

      <InsightsCampaignModal
        isOpen={showInsightsCampaignModal}
        onClose={() => setShowInsightsCampaignModal(false)}
        onSuccess={() => {
          setToast({
            message: 'Campaign created successfully from insights!',
            type: 'success',
          });
          triggerSilentRefresh();
        }}
        insightsSummary={insights.ia_summary || ''}
        trendingTopics={insights.trending_topics || []}
      />

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          isVisible={!!toast}
          onClose={() => setToast(null)}
        />
      )}

      <Reveal index={6}>
        <footer className="flex flex-col items-center justify-between gap-2 pt-4 text-center text-xs tabular-nums tracking-wide text-white/35 sm:flex-row">
          <span>
            {lastRefreshed
              ? t('admin.dashboard.footer_as_of').replace('{date}', lastRefreshed.toLocaleString())
              : t('admin.dashboard.footer_loading')}
          </span>
          <span>{t('admin.dashboard.footer_range').replace('{days}', String(timeRange))}</span>
        </footer>
      </Reveal>
    </div>
  );
}
