'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  PaperAirplaneIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';
import { triggerUserCheckin } from '@/services/adminSchedulerApi';

export function CheckinsTab() {
  const [userId, setUserId] = useState('');
  const [reason, setReason] = useState('manual_admin');

  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const mutation = useMutation({
    mutationFn: () => triggerUserCheckin(parseInt(userId, 10), reason),
    onMutate: () => {
      setStatus('loading');
    },
    onSuccess: (data) => {
      setStatus('success');
      setMessage(data.detail || 'Check-in triggered successfully.');
      setTimeout(() => setStatus('idle'), 5000);
      setUserId('');
      setReason('manual_admin');
    },
    onError: (error: unknown) => {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'Failed to trigger check-in.');
      setTimeout(() => setStatus('idle'), 5000);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    mutation.mutate();
  };

  return (
    <div className="max-w-3xl">
      <div className="relative overflow-hidden rounded-4xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-md md:p-12">
        <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 -translate-y-1/2 translate-x-1/3 rounded-full bg-[#FFCA40]/5 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-64 w-64 -translate-x-1/3 translate-y-1/2 rounded-full bg-blue-500/5 blur-3xl" />

        <div className="relative z-10 grid grid-cols-1 gap-10 md:grid-cols-5">
          <div className="space-y-6 md:col-span-2">
            <div className="w-fit rounded-2xl border border-[#FFCA40]/20 bg-[#FFCA40]/10 p-4">
              <PaperAirplaneIcon className="h-8 w-8 text-[#FFCA40]" />
            </div>
            <div>
              <h2 className="mb-3 text-3xl font-bold text-white">Manual Check-in</h2>
              <p className="text-base leading-relaxed text-white/60">
                Manually trigger a proactive check-in message (in-app + email) for a specific student.
                This bypasses the scheduler and immediately queues a check-in intervention.
              </p>
            </div>
          </div>

          <div className="md:col-span-3">
            <AnimatePresence>
              {status !== 'idle' && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginBottom: 24 }}
                  exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                  className="overflow-hidden"
                >
                  <div
                    className={`flex items-start gap-4 rounded-2xl p-4 text-sm ${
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
                        {status === 'loading' ? 'Queuing check-in request...' : message}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label
                  htmlFor="userId"
                  className="mb-2 block text-sm font-bold uppercase tracking-wide text-white/80"
                >
                  Student User ID <span className="text-red-400">*</span>
                </label>
                <input
                  id="userId"
                  type="number"
                  required
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  className="w-full rounded-2xl border border-white/10 bg-black/40 px-5 py-4 text-lg text-white placeholder-white/20 transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] focus:border-[#FFCA40] focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/20"
                  placeholder="Enter numerical ID..."
                />
              </div>

              <div>
                <label
                  htmlFor="reason"
                  className="mb-2 block text-sm font-bold uppercase tracking-wide text-white/80"
                >
                  Trigger Reason
                </label>
                <input
                  id="reason"
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-2xl border border-white/10 bg-black/40 px-5 py-4 text-lg text-white placeholder-white/20 transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] focus:border-[#FFCA40] focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/20"
                  placeholder="e.g. follow_up, high_risk"
                />
                <p className="mt-3 flex items-center gap-1.5 text-xs text-white/40">
                  <ExclamationCircleIcon className="h-4 w-4" />
                  Included in system logs for auditing.
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={mutation.isPending || !userId}
                  className="flex w-full items-center justify-center gap-3 rounded-2xl bg-[#FFCA40] py-4 text-lg font-extrabold text-[#001D58] shadow-[0_0_20px_rgba(255,202,64,0.15)] transition-[background-color,box-shadow,opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:bg-[#FFCA40]/90 hover:shadow-[0_0_30px_rgba(255,202,64,0.25)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  {mutation.isPending ? (
                    <>
                      <div className="h-6 w-6 animate-spin rounded-full border-4 border-[#00153a]/30 border-t-[#00153a]" />
                      Sending Request...
                    </>
                  ) : (
                    <>
                      <PaperAirplaneIcon className="h-6 w-6" />
                      Send Proactive Check-in
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
