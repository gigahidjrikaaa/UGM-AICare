'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircleIcon,
  PlayIcon,
  SparklesIcon,
  UserGroupIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';
import { runJobNow } from '@/services/adminSchedulerApi';

export function CounselorRemindersTab() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const runMutation = useMutation({
    mutationFn: () => runJobNow('counselor_reminder_job'),
    onMutate: () => {
      setStatus('loading');
    },
    onSuccess: (data) => {
      setStatus('success');
      setMessage(data.detail || 'Counselor reminder job triggered successfully.');
      setTimeout(() => setStatus('idle'), 5000);
    },
    onError: (error: unknown) => {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'Failed to trigger job.');
      setTimeout(() => setStatus('idle'), 5000);
    },
  });

  return (
    <div className="max-w-3xl">
      <div className="relative flex flex-col items-center overflow-hidden rounded-4xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl backdrop-blur-md md:p-12">
        <div className="pointer-events-none absolute right-0 top-0 h-80 w-80 -translate-y-1/2 translate-x-1/4 rounded-full bg-[#75BFFF]/5 blur-3xl" />

        <div className="relative z-10 flex w-full max-w-xl flex-col items-center">
          <div className="mb-6 rounded-3xl border border-[#75BFFF]/20 bg-[#75BFFF]/10 p-5 shadow-[0_0_30px_rgba(117,191,255,0.15)]">
            <UserGroupIcon className="h-12 w-12 text-[#75BFFF]" />
          </div>

          <h2 className="mb-4 text-3xl font-bold text-white">Counselor Reminders</h2>

          <div className="mb-10 space-y-4 text-lg leading-relaxed text-white/60">
            <p>
              Instantly evaluate all active cases and send in-app notifications and summary emails
              to counselors detailing which of their assignments need follow-up.
            </p>
          </div>

          <div className="w-full">
            <AnimatePresence>
              {status !== 'idle' && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginBottom: 24 }}
                  exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                  className="overflow-hidden"
                >
                  <div
                    className={`flex items-start gap-4 rounded-2xl p-4 text-left text-sm ${
                      status === 'success'
                        ? 'border border-green-500/20 bg-green-500/10 text-green-400'
                        : status === 'error'
                        ? 'border border-red-500/20 bg-red-500/10 text-red-400'
                        : 'border border-blue-500/20 bg-blue-500/10 text-blue-400'
                    }`}
                  >
                    {status === 'success' && (
                      <CheckCircleIcon className="mt-0.5 h-6 w-6 shrink-0" />
                    )}
                    {status === 'error' && (
                      <XCircleIcon className="mt-0.5 h-6 w-6 shrink-0" />
                    )}
                    {status === 'loading' && (
                      <div className="mt-0.5 h-6 w-6 shrink-0 animate-spin rounded-full border-[3px] border-blue-400/30 border-t-blue-400" />
                    )}
                    <div>
                      <div className="mb-1 text-base font-bold">
                        {status === 'success'
                          ? 'Success'
                          : status === 'error'
                          ? 'Error'
                          : 'Processing'}
                      </div>
                      <div className="opacity-90">
                        {status === 'loading' ? 'Triggering reminder job...' : message}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex w-full flex-col gap-4 sm:flex-row">
            <button
              type="button"
              onClick={() => runMutation.mutate()}
              disabled={runMutation.isPending}
              className="flex flex-1 items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/10 py-4 text-lg font-bold text-white shadow-lg transition-[background-color,border-color,opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
            >
              {runMutation.isPending ? (
                <div className="h-6 w-6 animate-spin rounded-full border-4 border-white/30 border-t-white" />
              ) : (
                <PlayIcon className="h-6 w-6" />
              )}
              Run Reminders Now
            </button>

            <Link
              href="/admin/campaigns"
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-[#FFCA40]/30 bg-transparent py-4 text-lg font-bold text-[#FFCA40] transition-[background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:border-[#FFCA40]/60 hover:bg-[#FFCA40]/5"
            >
              <SparklesIcon className="h-5 w-5" />
              Manage Campaigns
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
