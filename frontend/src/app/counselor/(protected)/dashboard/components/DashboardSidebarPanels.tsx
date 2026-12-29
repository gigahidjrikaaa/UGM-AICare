'use client';

import Link from 'next/link';
import {
  FiAlertTriangle,
  FiCalendar,
  FiClipboard,
  FiEye,
  FiHeart,
  FiMessageSquare,
  FiTrendingDown,
  FiTrendingUp,
} from 'react-icons/fi';
import type { ProgressItem, TrendSummary } from '../types';

export function PriorityFollowUpCard({
  isLoading,
  hasItems,
  urgentFocusPatients,
}: {
  isLoading: boolean;
  hasItems: boolean;
  urgentFocusPatients: ProgressItem[];
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]">
      <div className="mb-4 flex items-center gap-2">
        <FiTrendingDown className="h-5 w-5 text-[#E88D72]" />
        <h2 className="text-lg font-semibold text-[#F8FAFC]">Priority Follow-up</h2>
      </div>
      {isLoading && !hasItems ? (
        <div className="space-y-3">
          <div className="h-16 animate-pulse motion-reduce:animate-none rounded-xl border border-[#E88D72]/25 bg-[#E88D72]/10" />
          <div className="h-16 animate-pulse motion-reduce:animate-none rounded-xl border border-[#E88D72]/25 bg-[#E88D72]/10" />
        </div>
      ) : urgentFocusPatients.length === 0 ? (
        <p className="text-sm text-slate-400">No declining patient trajectories detected.</p>
      ) : (
        <div className="space-y-2.5">
          {urgentFocusPatients.map((item) => (
            <Link
              key={item.user_hash}
              href={`/counselor/patients/${item.user_hash}`}
              className="flex items-center justify-between rounded-xl border border-[#E88D72]/32 bg-[#E88D72]/12 px-4 py-3 transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E88D72]/55 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/18 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
            >
              <div>
                <p className="font-mono text-sm text-[#F7C6B6]">{item.user_hash}</p>
                <p className="mt-0.5 text-xs text-[#F7C6B6]/75">
                  {item.active_cases} active cases in follow-up
                </p>
              </div>
              <span className="text-xs font-medium text-[#E88D72]">Open profile</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function CaseloadSignalsCard({
  isLoading,
  trendSummary,
}: {
  isLoading: boolean;
  trendSummary: TrendSummary;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]">
      <h3 className="mb-4 text-lg font-semibold text-[#F8FAFC]">Caseload Signals</h3>
      <div className="space-y-2.5">
        <div className="flex items-center justify-between rounded-xl border border-[#6EC4A7]/30 bg-[#6EC4A7]/12 px-3.5 py-2.5">
          <span className="text-sm text-[#6EC4A7]">Improving</span>
          <span className="font-semibold tabular-nums text-[#6EC4A7]">
            {isLoading ? '--' : trendSummary.improving}
          </span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-[#8BB8E8]/28 bg-[#8BB8E8]/12 px-3.5 py-2.5">
          <span className="text-sm text-[#8BB8E8]">Stable</span>
          <span className="font-semibold tabular-nums text-[#8BB8E8]">
            {isLoading ? '--' : trendSummary.stable}
          </span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-[#E88D72]/32 bg-[#E88D72]/13 px-3.5 py-2.5">
          <span className="text-sm text-[#E88D72]">Declining</span>
          <span className="font-semibold tabular-nums text-[#E88D72]">
            {isLoading ? '--' : trendSummary.declining}
          </span>
        </div>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-slate-400">
        Signals are derived from counselor-scoped case, triage, and intervention progress snapshots.
      </p>
    </div>
  );
}

const QUICK_ACTIONS = [
  { href: '/counselor/escalations', label: 'Review Intake Escalations', Icon: FiAlertTriangle },
  {
    href: '/counselor/cases?status=in_progress&source=dashboard',
    label: 'Continue Active Cases',
    Icon: FiClipboard,
  },
  { href: '/counselor/conversations', label: 'Review Conversations', Icon: FiMessageSquare },
  { href: '/counselor/progress', label: 'Track Patient Progress', Icon: FiTrendingUp },
  { href: '/counselor/appointments', label: 'Manage Appointments', Icon: FiCalendar },
  { href: '/counselor/messages', label: 'Student Messages', Icon: FiMessageSquare },
  { href: '/counselor/peer-support', label: 'Peer Support Inbox', Icon: FiHeart },
  { href: '/counselor/supervision', label: 'Supervision Review', Icon: FiEye },
] as const;

export function QuickActionsCard() {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]">
      <h3 className="mb-4 text-lg font-semibold text-[#F8FAFC]">Quick Actions</h3>
      <div className="space-y-1.5">
        {QUICK_ACTIONS.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-3 rounded-xl bg-[#021029]/70 border border-white/[0.06] px-3.5 py-2.5 text-sm text-slate-200 transition-[border-color,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/20 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
          >
            <Icon className="h-4 w-4 text-[#FFCA40]" />
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}
