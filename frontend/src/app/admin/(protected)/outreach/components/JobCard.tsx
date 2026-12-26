'use client';

import { memo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDaysIcon,
  CheckCircleIcon,
  ClockIcon,
  PencilSquareIcon,
  PlayIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';
import {
  rescheduleJob,
  runJobNow,
  toggleJob,
  type SchedulerJob,
} from '@/services/adminSchedulerApi';

function formatJobName(id: string): string {
  return id
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export const JobCard = memo(function JobCard({ job }: { job: SchedulerJob }) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [hour, setHour] = useState<number | ''>('');
  const [minute, setMinute] = useState<number | ''>('');
  const [dayOfWeek, setDayOfWeek] = useState('');

  const [runStatus, setRunStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [runMessage, setRunMessage] = useState('');

  const toggleMutation = useMutation({
    mutationFn: (enabled: boolean) => toggleJob(job.id, enabled),
    onMutate: async (newEnabled) => {
      await queryClient.cancelQueries({ queryKey: ['scheduler-jobs'] });
      const previousJobs = queryClient.getQueryData<SchedulerJob[]>(['scheduler-jobs']);
      if (previousJobs) {
        queryClient.setQueryData<SchedulerJob[]>(
          ['scheduler-jobs'],
          previousJobs.map((j) => (j.id === job.id ? { ...j, enabled: newEnabled } : j)),
        );
      }
      return { previousJobs };
    },
    onError: (_err, _newEnabled, context) => {
      if (context?.previousJobs) {
        queryClient.setQueryData(['scheduler-jobs'], context.previousJobs);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['scheduler-jobs'] });
    },
  });

  const runMutation = useMutation({
    mutationFn: () => runJobNow(job.id),
    onMutate: () => {
      setRunStatus('loading');
    },
    onSuccess: (data) => {
      setRunStatus('success');
      setRunMessage(data.detail || 'Job triggered successfully.');
      setTimeout(() => setRunStatus('idle'), 4000);
    },
    onError: (error: unknown) => {
      setRunStatus('error');
      setRunMessage(error instanceof Error ? error.message : 'Failed to trigger job.');
      setTimeout(() => setRunStatus('idle'), 4000);
    },
  });

  const rescheduleMutation = useMutation({
    mutationFn: () =>
      rescheduleJob(job.id, Number(hour) || 0, Number(minute) || 0, dayOfWeek || undefined),
    onSuccess: () => {
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ['scheduler-jobs'] });
      setHour('');
      setMinute('');
      setDayOfWeek('');
    },
  });

  const handleToggle = () => {
    toggleMutation.mutate(!job.enabled);
  };

  const handleEditClick = () => {
    if (!isEditing) {
      setHour('');
      setMinute('');
      setDayOfWeek('');
    }
    setIsEditing(!isEditing);
  };

  return (
    <div
      className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-white/5 backdrop-blur-md transition-[background-color,box-shadow] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/10 hover:shadow-2xl hover:shadow-black/50 ${
        job.enabled ? 'border-white/10' : 'border-white/5'
      }`}
    >
      <div
        className={`absolute left-0 top-0 h-1 w-full transition-colors duration-500 ${
          job.enabled ? 'bg-[#FFCA40] shadow-[0_0_15px_#FFCA40]' : 'bg-transparent'
        }`}
      />

      <div className="flex grow flex-col p-6">
        <div className="mb-6 flex items-start justify-between">
          <div className="pr-4">
            <h3
              className={`mb-2 text-xl font-bold transition-colors ${
                job.enabled ? 'text-white' : 'text-white/50'
              }`}
            >
              {formatJobName(job.id)}
            </h3>
            <p
              className="line-clamp-2 text-sm leading-relaxed text-white/50"
              title={job.description}
            >
              {job.description || 'No description available for this automation.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggle}
            disabled={toggleMutation.isPending}
            className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#FFCA40] focus:ring-offset-2 focus:ring-offset-[#00153a] ${
              job.enabled ? 'bg-[#FFCA40]' : 'bg-white/10 hover:bg-white/20'
            } ${toggleMutation.isPending ? 'cursor-not-allowed opacity-50' : ''}`}
            role="switch"
            aria-checked={job.enabled}
          >
            <motion.span
              layout
              className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow-md ring-0 transition-transform duration-300 ease-in-out ${
                job.enabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="mb-6 grow space-y-3">
          <div
            className={`flex items-center gap-4 rounded-2xl border bg-black/20 p-4 transition-colors ${
              job.enabled ? 'border-white/5' : 'border-transparent opacity-60'
            }`}
          >
            <div
              className={`rounded-xl p-2.5 ${
                job.enabled ? 'bg-[#FFCA40]/10 text-[#FFCA40]' : 'bg-white/5 text-white/40'
              }`}
            >
              <ClockIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="mb-1 text-[11px] font-bold uppercase tracking-widest text-white/40">
                Schedule (Cron)
              </div>
              <div
                className={`font-mono text-sm font-medium tracking-wide ${
                  job.enabled ? 'text-[#FFCA40]' : 'text-white/40'
                }`}
              >
                {job.cron_expression || 'None'}
              </div>
            </div>
          </div>

          <div
            className={`flex items-center gap-4 rounded-2xl border bg-black/20 p-4 transition-colors ${
              job.enabled ? 'border-white/5' : 'border-transparent opacity-60'
            }`}
          >
            <div
              className={`rounded-xl p-2.5 ${
                job.enabled ? 'bg-green-400/10 text-green-400' : 'bg-white/5 text-white/40'
              }`}
            >
              <CalendarDaysIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="mb-1 text-[11px] font-bold uppercase tracking-widest text-white/40">
                Next Run
              </div>
              <div
                className={`text-sm font-medium ${
                  job.enabled ? 'text-white' : 'text-red-400/70'
                }`}
              >
                {job.enabled && job.next_run_time
                  ? new Date(job.next_run_time).toLocaleString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Paused'}
              </div>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {runStatus !== 'idle' && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginBottom: 0 }}
              animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              className="overflow-hidden"
            >
              <div
                className={`flex items-center gap-3 rounded-xl p-3.5 text-sm font-medium backdrop-blur-md ${
                  runStatus === 'success'
                    ? 'border border-green-500/20 bg-green-500/10 text-green-400'
                    : runStatus === 'error'
                    ? 'border border-red-500/20 bg-red-500/10 text-red-400'
                    : 'border border-blue-500/20 bg-blue-500/10 text-blue-400'
                }`}
              >
                {runStatus === 'success' && <CheckCircleIcon className="h-5 w-5 shrink-0" />}
                {runStatus === 'error' && <XCircleIcon className="h-5 w-5 shrink-0" />}
                {runStatus === 'loading' && (
                  <div className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-blue-400/30 border-t-blue-400" />
                )}
                <span className="truncate">
                  {runStatus === 'loading' ? 'Executing job...' : runMessage}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-auto flex gap-3 pt-2">
          <button
            type="button"
            onClick={() => runMutation.mutate()}
            disabled={runMutation.isPending || toggleMutation.isPending}
            className="group/btn flex flex-1 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 py-3.5 font-bold text-white transition-[color,background-color,border-color,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-transparent hover:bg-[#FFCA40] hover:text-[#001D58] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {runMutation.isPending ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <PlayIcon className="h-5 w-5 transition-transform group-hover/btn:scale-110" />
            )}
            Run Now
          </button>

          <button
            type="button"
            onClick={handleEditClick}
            className={`flex w-14 items-center justify-center rounded-2xl border transition-[color,background-color,border-color,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
              isEditing
                ? 'scale-95 border-white/30 bg-white/20 text-white shadow-inner'
                : 'border-white/10 bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
            }`}
            title="Edit Schedule"
          >
            <PencilSquareIcon className="h-5 w-5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isEditing && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden border-t border-white/5 bg-black/40"
          >
            <div className="p-6">
              <h4 className="mb-5 flex items-center gap-2 text-sm font-bold text-white/90">
                <PencilSquareIcon className="h-4 w-4 text-[#FFCA40]" />
                Reschedule Automation
              </h4>
              <div className="mb-6 grid grid-cols-2 gap-5">
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-white/50">
                    Hour (0-23)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="23"
                    value={hour}
                    onChange={(e) =>
                      setHour(e.target.value === '' ? '' : parseInt(e.target.value, 10))
                    }
                    className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white transition-colors focus:border-[#FFCA40] focus:outline-none focus:ring-1 focus:ring-[#FFCA40]"
                    placeholder="e.g. 9"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-white/50">
                    Minute (0-59)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={minute}
                    onChange={(e) =>
                      setMinute(e.target.value === '' ? '' : parseInt(e.target.value, 10))
                    }
                    className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white transition-colors focus:border-[#FFCA40] focus:outline-none focus:ring-1 focus:ring-[#FFCA40]"
                    placeholder="e.g. 30"
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-white/50">
                    Day of Week (Optional)
                  </label>
                  <input
                    type="text"
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white transition-colors focus:border-[#FFCA40] focus:outline-none focus:ring-1 focus:ring-[#FFCA40]"
                    placeholder="e.g. mon-fri or mon,wed,fri"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl px-5 py-2.5 text-sm font-medium text-white/60 transition-colors hover:bg-white/5 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => rescheduleMutation.mutate()}
                  disabled={rescheduleMutation.isPending || hour === '' || minute === ''}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-6 py-2.5 text-sm font-bold text-white transition-[background-color,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/20 disabled:opacity-50"
                >
                  {rescheduleMutation.isPending ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Saving...
                    </>
                  ) : (
                    'Save Schedule'
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
