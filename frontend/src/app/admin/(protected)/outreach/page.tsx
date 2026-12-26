'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ClockIcon,
  PaperAirplaneIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
import { FOCUS_RING } from '@/components/ui/a11y';
import { AdminPageHeader } from '@/components/ui/admin/kit';
import { OutreachNav } from '@/components/ui/admin/AdminSectionNav';
import { getSchedulerJobs } from '@/services/adminSchedulerApi';
import { AutomationsTab } from './components/AutomationsTab';
import { CheckinsTab } from './components/CheckinsTab';
import { CounselorRemindersTab } from './components/CounselorRemindersTab';

type OutreachTabId = 'automations' | 'checkins' | 'counselor-reminders';

const OUTREACH_TABS: ReadonlyArray<{
  id: OutreachTabId;
  label: string;
  icon: typeof ClockIcon;
}> = [
  { id: 'automations', label: 'Automations', icon: ClockIcon },
  { id: 'checkins', label: 'Check-ins', icon: PaperAirplaneIcon },
  { id: 'counselor-reminders', label: 'Counselor Reminders', icon: UserGroupIcon },
];

export default function OutreachPage() {
  const [activeTab, setActiveTab] = useState<OutreachTabId>('automations');
  const shouldReduceMotion = useReducedMotion();

  const { data: jobs, isLoading, error } = useQuery({
    queryKey: ['scheduler-jobs'],
    queryFn: getSchedulerJobs,
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Outreach"
        subtitle="Manage student check-ins and counselor reminders."
      />
      <OutreachNav />

      <div
        role="tablist"
        aria-label="Outreach sections"
        className="hide-scrollbar flex gap-2 overflow-x-auto border-b border-white/10 pb-px"
      >
        {OUTREACH_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              id={`outreach-tab-${tab.id}`}
              role="tab"
              aria-selected={isActive}
              aria-controls={`outreach-panel-${tab.id}`}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 whitespace-nowrap px-6 py-4 text-sm font-medium transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] rounded-t-lg ${FOCUS_RING} ${
                isActive ? 'text-[#FFCA40]' : 'text-white/60 hover:text-white'
              }`}
            >
              <Icon
                className={`h-5 w-5 ${isActive ? 'text-[#FFCA40]' : 'text-white/40'}`}
                aria-hidden="true"
              />
              {tab.label}
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FFCA40] shadow-[0_-2px_10px_rgba(255,202,64,0.5)]"
                  initial={false}
                  transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 30 }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="min-h-125 pt-2">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            id={`outreach-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`outreach-tab-${activeTab}`}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          >
            {activeTab === 'automations' && (
              <AutomationsTab jobs={jobs} isLoading={isLoading} error={error} />
            )}
            {activeTab === 'checkins' && <CheckinsTab />}
            {activeTab === 'counselor-reminders' && <CounselorRemindersTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
