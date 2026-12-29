'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ChartBarIcon, ClockIcon, UserGroupIcon } from '@heroicons/react/24/outline';
import { useAdminCounselors, useAdminCounselorStats } from '@/hooks/useCounselors';
import type { CounselorResponse } from '@/lib/appointments-api';
import { EASE } from './primitives';

const MAX_ON_DUTY_ITEMS = 8;

function calculateCompletionRate(completed: number, total: number): number {
  if (total <= 0) {
    return 0;
  }

  return (completed / total) * 100;
}

function classifyWorkload(upcomingAppointments: number): {
  label: 'Low' | 'Moderate' | 'High';
  barClass: string;
  textClass: string;
  width: number;
} {
  if (upcomingAppointments <= 2) {
    return {
      label: 'Low',
      barClass: 'bg-[#6EC4A7]',
      textClass: 'text-[#6EC4A7]',
      width: 30,
    };
  }

  if (upcomingAppointments <= 5) {
    return {
      label: 'Moderate',
      barClass: 'bg-[#FFCA40]',
      textClass: 'text-[#FFCA40]',
      width: 65,
    };
  }

  return {
    label: 'High',
    barClass: 'bg-[#E88D72]',
    textClass: 'text-[#E88D72]',
    width: 100,
  };
}

function CounselorDutyRow({ counselor, index }: { counselor: CounselorResponse; index: number }) {
  const { data: stats, isLoading } = useAdminCounselorStats(counselor.id);

  const totalAppointments = stats?.total_appointments ?? 0;
  const completedAppointments = stats?.completed_appointments ?? 0;
  const upcomingAppointments = stats?.upcoming_appointments ?? 0;
  const totalPatients = stats?.total_patients ?? 0;

  const completionRate = calculateCompletionRate(completedAppointments, totalAppointments);
  const workload = classifyWorkload(upcomingAppointments);

  return (
    <tr className="border-b border-white/10 transition-colors duration-150 last:border-b-0 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.03]">
      <td className="px-4 py-3 text-sm text-[#F8FAFC]">
        <div className="flex flex-col">
          <span className="font-semibold">{counselor.name}</span>
          <span className="text-xs text-slate-400">{counselor.specialization || 'General Counseling'}</span>
        </div>
      </td>
      <td className="px-4 py-3 text-sm tabular-nums text-slate-300">
        {isLoading ? <span className="text-slate-500">…</span> : totalPatients}
      </td>
      <td className="px-4 py-3 text-sm tabular-nums text-slate-300">
        {isLoading ? <span className="text-slate-500">…</span> : `${completionRate.toFixed(0)}%`}
      </td>
      <td className="px-4 py-3 text-sm">
        {isLoading ? (
          <span className="text-slate-500">…</span>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className={workload.textClass}>{workload.label}</span>
              <span className="tabular-nums text-slate-400">{upcomingAppointments} upcoming</span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: workload.width / 100 }}
                style={{ transformOrigin: 'left' }}
                transition={{ duration: 0.35, ease: EASE, delay: Math.min(index * 0.03, 0.15) }}
                className={`h-1 rounded-full ${workload.barClass}`}
              />
            </div>
          </div>
        )}
      </td>
    </tr>
  );
}

export function OnDutyCounselorsPanel() {
  const { data, isLoading, error } = useAdminCounselors({ page: 1, page_size: 200 });

  const onDutyCounselors = (data?.counselors ?? [])
    .filter((counselor) => counselor.is_available)
    .slice(0, MAX_ON_DUTY_ITEMS);

  return (
    <section
      aria-label="On-duty counselors"
      className="h-full rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-[#F8FAFC]">Counselors On-duty</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Live availability, performance, and workload indicators
          </p>
        </div>
        <Link
          href="/admin/counselors"
          className="rounded-xl border border-white/15 px-3.5 py-2 text-xs font-medium text-slate-200 transition-[color,background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
        >
          Manage Counselors
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-20 animate-pulse motion-reduce:animate-none rounded-xl bg-[#021029]/70" />
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="rounded-xl border border-[#E88D72]/35 bg-[#E88D72]/13 p-4 text-sm text-[#F7C6B6]">
          Failed to load counselor data.
        </div>
      ) : onDutyCounselors.length === 0 ? (
        <div className="rounded-xl bg-[#021029]/70 p-5 text-sm text-slate-400">
          No counselors are currently marked as available.
        </div>
      ) : (
        <>
          <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            {[
              {
                label: 'On-duty Count',
                value: String(onDutyCounselors.length),
                icon: <UserGroupIcon className="h-3.5 w-3.5" />,
              },
              {
                label: 'Average Rating',
                value: (
                  onDutyCounselors.reduce((acc, item) => acc + item.rating, 0) /
                  onDutyCounselors.length
                ).toFixed(1),
                icon: <ChartBarIcon className="h-3.5 w-3.5" />,
              },
              {
                label: 'Avg Experience',
                value: `${Math.round(
                  onDutyCounselors.reduce((acc, item) => acc + (item.years_of_experience ?? 0), 0) /
                    onDutyCounselors.length,
                )}y`,
                icon: <ClockIcon className="h-3.5 w-3.5" />,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl bg-[#021029]/70 p-3.5"
              >
                <div className="mb-1.5 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.1em] text-slate-400">
                  {stat.icon}
                  {stat.label}
                </div>
                <p className="text-2xl font-semibold tabular-nums tracking-tight text-[#F8FAFC]">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-[0.1em] text-slate-400">
                  <th className="px-4 py-2 font-medium">Counselor</th>
                  <th className="px-4 py-2 font-medium">Active Patients</th>
                  <th className="px-4 py-2 font-medium">Completion</th>
                  <th className="px-4 py-2 font-medium">Workload</th>
                </tr>
              </thead>
              <tbody>
                {onDutyCounselors.map((counselor, index) => (
                  <CounselorDutyRow
                    key={counselor.id}
                    counselor={counselor}
                    index={index}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
