'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowPathIcon,
  BookOpenIcon,
  ShieldExclamationIcon,
} from '@heroicons/react/24/outline';
import { Toast } from '@/components/admin/dashboard/Toast';
import {
  getScreeningDashboard,
  listScreeningProfiles,
  markProfileReviewed,
} from '@/services/adminScreeningApi';
import type {
  RiskLevel,
  ScreeningDashboard,
  ScreeningProfile,
} from '@/types/admin/screening';
import { AdminErrorBanner, PageSpinner } from '@/components/ui/admin/kit';
import { MethodologyPanel } from './components/MethodologyPanel';
import { ScreeningOverviewBanners } from './components/ScreeningOverviewBanners';
import { RiskAnalyticsColumn } from './components/RiskAnalyticsColumn';
import { ScreeningProfilesColumn } from './components/ScreeningProfilesColumn';
import { ScreeningDetailModal } from './components/ScreeningDetailModal';

export default function AdminScreeningPage() {
  const [dashboard, setDashboard] = useState<ScreeningDashboard | null>(null);
  const [profiles, setProfiles] = useState<ScreeningProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProfile, setSelectedProfile] = useState<ScreeningProfile | null>(
    null,
  );
  const [riskFilter, setRiskFilter] = useState<RiskLevel | 'all'>('all');
  const [attentionFilter, setAttentionFilter] = useState<boolean | undefined>(
    undefined,
  );
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);
  const [markingReviewed, setMarkingReviewed] = useState<number | null>(null);
  const [showInstrumentInfo, setShowInstrumentInfo] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [dashboardData, profilesData] = await Promise.all([
        getScreeningDashboard(),
        listScreeningProfiles({
          risk_level: riskFilter !== 'all' ? riskFilter : undefined,
          requires_attention: attentionFilter,
          limit: 50,
        }),
      ]);

      setDashboard(dashboardData);
      setProfiles(profilesData.profiles);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Failed to load screening data';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [riskFilter, attentionFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleMarkReviewed = useCallback(
    async (userId: number) => {
      setMarkingReviewed(userId);
      try {
        await markProfileReviewed(userId);
        setToast({ message: 'Profile marked as reviewed', type: 'success' });
        void loadData();
        setSelectedProfile((prev) => (prev?.user_id === userId ? null : prev));
      } catch {
        setToast({
          message: 'Failed to mark profile as reviewed',
          type: 'error',
        });
      } finally {
        setMarkingReviewed(null);
      }
    },
    [loadData],
  );

  if (loading) {
    return <PageSpinner label="Loading clinical screening data..." />;
  }

  if (error) {
    return <AdminErrorBanner message={error} onRetry={loadData} />;
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 lg:space-y-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 md:p-8 relative overflow-hidden shadow-2xl shadow-[#001030]/50"
      >
        <div className="absolute top-0 right-0 p-40 bg-[#FFCA40]/5 rounded-full blur-[120px] -z-10 -mr-20 -mt-20 pointer-events-none" />
        <div className="absolute bottom-0 left-0 p-32 bg-blue-500/5 rounded-full blur-[100px] -z-10 -ml-20 -mb-20 pointer-events-none" />

        <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-5">
            <div className="p-3.5 bg-linear-to-br from-[#FFCA40]/20 to-[#FFCA40]/5 rounded-xl border border-[#FFCA40]/20 shadow-lg shadow-[#FFCA40]/10">
              <ShieldExclamationIcon className="w-7 h-7 text-[#FFCA40]" />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight mb-1.5 flex items-center gap-2">
                Clinical Screening{' '}
                <span className="text-[#FFCA40] font-light">Dashboard</span>
              </h1>
              <p className="text-white/60 text-sm max-w-2xl leading-relaxed">
                Population-level mental health screening indicators automatically mapped to validated instruments (PHQ-9, GAD-7, etc.). Assess risks, prioritize interventions, and review flagged clinical profiles.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto mt-2 xl:mt-0">
            <button
              type="button"
              onClick={() => setShowInstrumentInfo(!showInstrumentInfo)}
              className={`flex-1 xl:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-[color,background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] border ${
                showInstrumentInfo
                  ? 'bg-[#FFCA40]/15 border-[#FFCA40]/30 text-[#FFCA40] shadow-inner'
                  : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10 hover:border-white/20'
              }`}
            >
              <BookOpenIcon className="w-4 h-4" />
              {showInstrumentInfo ? 'Hide Methodology' : 'View Methodology'}
            </button>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="flex-1 xl:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-sm font-medium text-white/80 transition-[background-color,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-50"
            >
              <ArrowPathIcon
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
              />
              Refresh Data
            </button>
          </div>
        </div>
      </motion.div>

      <MethodologyPanel visible={showInstrumentInfo} />

      <ScreeningOverviewBanners dashboard={dashboard} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
        <RiskAnalyticsColumn dashboard={dashboard} />

        <ScreeningProfilesColumn
          profiles={profiles}
          riskFilter={riskFilter}
          attentionFilter={attentionFilter}
          markingReviewed={markingReviewed}
          onRiskFilterChange={setRiskFilter}
          onToggleAttentionFilter={() =>
            setAttentionFilter((prev) => (prev === true ? undefined : true))
          }
          onSelectProfile={setSelectedProfile}
          onMarkReviewed={handleMarkReviewed}
        />
      </div>

      <ScreeningDetailModal
        profile={selectedProfile}
        markingReviewed={markingReviewed}
        onClose={() => setSelectedProfile(null)}
        onMarkReviewed={handleMarkReviewed}
      />

      <Toast
        message={toast?.message || ''}
        type={toast?.type || 'info'}
        isVisible={!!toast}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
