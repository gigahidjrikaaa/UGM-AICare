"use client";

import { useState, Suspense, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { startOfMonth, format } from 'date-fns';
import toast from 'react-hot-toast';
import {
  FiBarChart2,
  FiBookOpen,
  FiSearch,
  FiMessageSquare,
  FiPlus,
  FiCalendar,
  FiDownload,
  FiArrowRight,
  FiCheck,
  FiEdit,
} from 'react-icons/fi';
import ChatHistoryViewer from '@/components/features/journaling/ChatHistoryViewer';
import DailyJournal from '@/components/features/journaling/DailyJournal';
import { JournalingPageSkeleton } from '@/components/ui/GlobalSkeleton';
import EnhancedActivityCalendar from '@/components/features/journaling/EnhancedActivityCalendar';
import JournalEntryModal from '@/components/features/journaling/JournalEntryModal';
import AffectiveTrackingDashboard from '@/components/features/journaling/MoodTrackingDashboard';
import JournalSearchFilters from '@/components/features/journaling/JournalSearchFilters';
import JournalExportButton from '@/components/features/journaling/JournalExportButton';
import { SanctuaryAlert, SanctuaryButton, SanctuaryCard } from '@/components/ui/SanctuaryPrimitives';
import { FOCUS_RING, SANCTUARY_EASING, SANCTUARY_LAYOUT, SANCTUARY_MOTION } from '@/lib/designSystem';
import apiClient from '@/services/api';
import type { JournalEntryItem } from '@/types/api';

type JournalTab = 'analytics' | 'daily' | 'search' | 'history';

interface ActivitySummary {
  [dateStr: string]: { hasJournal: boolean; hasConversation: boolean };
}

interface ActivitySummaryResponse {
  summary: ActivitySummary;
  currentStreak: number;
  longestStreak: number;
}

const TABS: Array<{ id: JournalTab; label: string; Icon: typeof FiBookOpen }> = [
  { id: 'daily', label: 'Daily', Icon: FiBookOpen },
  { id: 'analytics', label: 'Analytics', Icon: FiBarChart2 },
  { id: 'search', label: 'Search', Icon: FiSearch },
  { id: 'history', label: 'History', Icon: FiMessageSquare },
];

export default function JournalingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState<JournalTab>('daily');
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()));
  const [activityData, setActivityData] = useState<ActivitySummary>({});
  const [isCalendarLoading, setIsCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const [currentStreak, setCurrentStreak] = useState<number>(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDateForModal, setSelectedDateForModal] = useState<string | undefined>(undefined);
  const [dailyJournalRefreshKey, setDailyJournalRefreshKey] = useState(0);
  const [searchResults, setSearchResults] = useState<JournalEntryItem[]>([]);
  const [, setIsSearchLoading] = useState(false);
  const [todayHasEntry, setTodayHasEntry] = useState(false);

  const fetchActivityData = useCallback(async (monthDate: Date) => {
    setIsCalendarLoading(true);
    setCalendarError(null);
    const monthStr = format(monthDate, 'yyyy-MM');
    try {
      const response = await apiClient.get<ActivitySummaryResponse>(
        `/activity-summary/?month=${monthStr}`,
      );
      const summary = response.data.summary || {};
      setActivityData(summary);
      setCurrentStreak(response.data.currentStreak || 0);
      setTodayHasEntry(summary[format(new Date(), 'yyyy-MM-dd')]?.hasJournal || false);
    } catch (err) {
      console.error('Error fetching activity summary:', err);
      toast.error('Failed to load activity data');
      setCalendarError('Failed to load activity data.');
      setActivityData({});
      setCurrentStreak(0);
    } finally {
      setIsCalendarLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActivityData(currentMonth);
  }, [currentMonth, fetchActivityData]);

  useEffect(() => {
    const tabParam = searchParams?.get('tab');
    if (tabParam === 'analytics' || tabParam === 'daily' || tabParam === 'search' || tabParam === 'history') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleOpenJournalModal = (dateString?: string) => {
    setSelectedDateForModal(dateString);
    setIsModalOpen(true);
  };

  const handleModalSaveSuccess = () => {
    setIsModalOpen(false);
    fetchActivityData(currentMonth);
    setDailyJournalRefreshKey((prev) => prev + 1);
  };

  const setTabAndUrl = (tab: JournalTab) => {
    setActiveTab(tab);
    try {
      const current = new URLSearchParams(searchParams?.toString());
      current.set('tab', tab);
      router.replace(`/journaling?${current.toString()}`);
    } catch {
      // Ignore URL sync errors in restricted contexts.
    }
  };

  const journalDaysThisMonth = Object.values(activityData).filter((d) => d.hasJournal).length;
  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const consistencyPct = Math.round((journalDaysThisMonth / daysInMonth) * 100);
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const kpiCards = [
    {
      label: 'This Month',
      value: String(journalDaysThisMonth),
      suffix: undefined,
      Icon: FiBookOpen,
      toneClass: 'bg-[#6EC4A7]/12 text-[#6EC4A7]',
    },
    {
      label: 'Streak',
      value: String(currentStreak),
      suffix: 'days',
      Icon: FiCalendar,
      toneClass: 'bg-[#FFCA40]/12 text-[#FFCA40]',
    },
    {
      label: 'Consistency',
      value: `${consistencyPct}%`,
      suffix: undefined,
      Icon: FiSearch,
      toneClass: 'bg-[#8BB8E8]/12 text-[#8BB8E8]',
    },
  ];

  return (
    <div className="min-h-screen bg-transparent">
      <div className={`${SANCTUARY_LAYOUT.container} pt-24 pb-16`}>
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: SANCTUARY_EASING }}
          className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#F8FAFC] md:text-4xl">
              <span className="text-[#FFCA40]">Aika</span> Journal
            </h1>
            <p className="mt-1.5 text-sm text-slate-300 sm:text-base">
              Your quiet space for reflection, mood patterns, and honest writing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SanctuaryButton
              variant={activeTab === 'analytics' ? 'secondary' : 'ghost'}
              size="md"
              onClick={() => setTabAndUrl('analytics')}
              className="hidden md:inline-flex"
            >
              <FiBarChart2 className="h-4 w-4 text-[#8BB8E8]" aria-hidden="true" />
              <span>Analytics</span>
            </SanctuaryButton>
            <SanctuaryButton variant="primary" size="md" onClick={() => handleOpenJournalModal(todayStr)}>
              <FiPlus className="h-4 w-4" aria-hidden="true" />
              <span>New Entry</span>
            </SanctuaryButton>
          </div>
        </motion.div>

        <div className="mb-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map(({ label, value, suffix, Icon, toneClass }) => (
            <SanctuaryCard key={label} padding="sm">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${toneClass}`}>
                  <Icon size={18} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
                  <p className="text-2xl font-bold text-[#F8FAFC] tabular-nums">
                    {value}{' '}
                    {suffix && <span className="text-sm font-normal text-slate-400">{suffix}</span>}
                  </p>
                </div>
              </div>
            </SanctuaryCard>
          ))}
          <SanctuaryCard padding="sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[#FFCA40]">
                <FiDownload size={18} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">Export</p>
                <JournalExportButton />
              </div>
            </div>
          </SanctuaryCard>
        </div>

        <SanctuaryCard accentTop={!todayHasEntry} padding="md" className="mb-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                  todayHasEntry ? 'bg-[#6EC4A7]/15 text-[#6EC4A7]' : 'bg-[#FFCA40]/15 text-[#FFCA40]'
                }`}
              >
                {todayHasEntry ? <FiCheck className="h-6 w-6" aria-hidden="true" /> : <FiEdit className="h-5 w-5" aria-hidden="true" />}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-[#F8FAFC] sm:text-xl">
                  {todayHasEntry ? 'Already written today' : 'Ready to write?'}
                </h2>
                <p className="mt-0.5 text-sm text-[#EFE6D5]/80">
                  {todayHasEntry
                    ? 'Your journal entry for today is saved safely.'
                    : 'Take a calm moment to put your day into words.'}
                </p>
              </div>
            </div>
            {!todayHasEntry && (
              <SanctuaryButton variant="primary" size="md" onClick={() => handleOpenJournalModal(todayStr)} className="shrink-0">
                <span>Write Now</span>
                <FiArrowRight className="h-4 w-4" aria-hidden="true" />
              </SanctuaryButton>
            )}
          </div>
        </SanctuaryCard>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="space-y-3 lg:sticky lg:top-24">
              <EnhancedActivityCalendar
                currentMonth={currentMonth}
                activityData={activityData}
                onMonthChange={setCurrentMonth}
                isLoading={isCalendarLoading}
                onDateClick={(date) => handleOpenJournalModal(format(date, 'yyyy-MM-dd'))}
              />
              {calendarError && (
                <SanctuaryAlert tone="terracotta">
                  <span>{calendarError}</span>
                </SanctuaryAlert>
              )}
            </div>
          </div>

          <div className="lg:col-span-8">
            <div
              role="tablist"
              aria-label="Journal sections"
              className="mb-5 flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-[#071A42]/85 p-1 md:hidden"
            >
              {TABS.map(({ id, label, Icon }) => {
                const selected = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setTabAndUrl(id)}
                    className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap ${SANCTUARY_MOTION.control} active:scale-[0.97] ${FOCUS_RING} ${
                      selected
                        ? 'bg-[#FFCA40] font-semibold text-[#000B1F]'
                        : 'text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white'
                    }`}
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <div role="tablist" aria-label="Journal sections" className="mb-5 hidden border-b border-white/10 md:flex">
              {TABS.map(({ id, label, Icon }) => {
                const selected = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setTabAndUrl(id)}
                    className={`flex min-h-11 items-center gap-2 border-b-2 px-5 text-sm font-medium ${SANCTUARY_MOTION.control} ${FOCUS_RING} ${
                      selected
                        ? 'border-[#FFCA40] text-[#FFCA40]'
                        : 'border-transparent text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white'
                    }`}
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: SANCTUARY_EASING }}
              >
                <Suspense fallback={<JournalingPageSkeleton />}>
                  {activeTab === 'analytics' && <AffectiveTrackingDashboard days={30} />}
                  {activeTab === 'daily' && (
                    <DailyJournal
                      onOpenModalRequest={handleOpenJournalModal}
                      refreshKey={dailyJournalRefreshKey}
                      displayMode="all"
                    />
                  )}
                  {activeTab === 'search' && (
                    <div className="space-y-4">
                      <JournalSearchFilters onResults={setSearchResults} onLoadingChange={setIsSearchLoading} />
                      <DailyJournal
                        onOpenModalRequest={handleOpenJournalModal}
                        refreshKey={dailyJournalRefreshKey}
                        displayMode="search"
                        searchResults={searchResults}
                      />
                    </div>
                  )}
                  {activeTab === 'history' && <ChatHistoryViewer />}
                </Suspense>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {isModalOpen && (
          <JournalEntryModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onSaveSuccess={handleModalSaveSuccess}
            initialDate={selectedDateForModal}
          />
        )}
      </div>
    </div>
  );
}
