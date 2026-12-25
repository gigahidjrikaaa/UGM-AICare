'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDaysIcon,
  ExclamationCircleIcon,
} from '@heroicons/react/24/outline';
import { PageSpinner } from '@/components/ui/admin/kit';
import type { SchedulerJob } from '@/services/adminSchedulerApi';
import { JobCard } from './JobCard';

export function AutomationsTab({
  jobs,
  isLoading,
  error,
}: {
  jobs?: SchedulerJob[];
  isLoading: boolean;
  error: unknown;
}) {
  if (isLoading) {
    return (
      <div className="py-20">
        <PageSpinner label="Loading workflows..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-start gap-4 rounded-2xl border border-red-500/20 bg-red-500/10 p-6 text-red-400 backdrop-blur-md">
        <ExclamationCircleIcon className="mt-0.5 h-6 w-6 shrink-0" />
        <div>
          <h3 className="text-lg font-semibold text-red-300">
            Failed to load scheduler jobs
          </h3>
          <p className="mt-1 text-red-400/70">
            Please try refreshing the page or check your connection.
          </p>
        </div>
      </div>
    );
  }

  if (!jobs || jobs.length === 0) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/5 py-32 text-center shadow-xl backdrop-blur-sm">
        <CalendarDaysIcon className="mx-auto mb-6 h-20 w-20 text-white/20" />
        <h3 className="mb-3 text-2xl font-bold text-white">No Automations Found</h3>
        <p className="mx-auto max-w-md text-lg text-white/60">
          There are currently no scheduled jobs configured in the system.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
      <AnimatePresence>
        {jobs.map((job, index) => (
          <motion.div
            key={job.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.1 }}
          >
            <JobCard job={job} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
