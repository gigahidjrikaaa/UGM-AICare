'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ClockIcon,
  PaperAirplaneIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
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

      <div className="hide-scrollbar flex gap-2 overflow-x-auto border-b border-white/10 pb-px">
        {OUTREACH_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 whitespace-nowrap px-6 py-4 text-sm font-medium transition-colors duration-300 ${
                isActive ? 'text-[#FFCA40]' : 'text-white/60 hover:text-white'
              }`}
            >
              <Icon
                className={`h-5 w-5 ${isActive ? 'text-[#FFCA40]' : 'text-white/40'}`}
              />
              {tab.label}
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FFCA40] shadow-[0_-2px_10px_rgba(255,202,64,0.5)]"
                  initial={false}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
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
            initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
            transition={{ duration: 0.3 }}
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
