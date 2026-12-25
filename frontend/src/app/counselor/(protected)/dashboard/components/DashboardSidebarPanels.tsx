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
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
      <div className="mb-4 flex items-center gap-2">
        <FiTrendingDown className="h-5 w-5 text-red-300" />
        <h2 className="text-lg font-semibold text-white">Priority Follow-up</h2>
      </div>
      {isLoading && !hasItems ? (
        <div className="space-y-3">
          <div className="h-16 animate-pulse rounded-lg border border-red-500/20 bg-red-500/10" />
          <div className="h-16 animate-pulse rounded-lg border border-red-500/20 bg-red-500/10" />
        </div>
      ) : urgentFocusPatients.length === 0 ? (
        <p className="text-sm text-white/60">No declining patient trajectories detected.</p>
      ) : (
        <div className="space-y-3">
          {urgentFocusPatients.map((item) => (
            <Link
              key={item.user_hash}
              href={`/counselor/patients/${item.user_hash}`}
              className="flex items-center justify-between rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 transition-colors hover:bg-red-500/15"
            >
              <div>
                <p className="font-mono text-sm text-red-200">{item.user_hash}</p>
                <p className="mt-0.5 text-xs text-red-100/70">
                  {item.active_cases} active cases in follow-up
                </p>
              </div>
              <span className="text-xs font-medium text-red-200">Open profile</span>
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
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
      <h3 className="mb-4 text-lg font-semibold text-white">Caseload Signals</h3>
      <div className="space-y-3">
        <div className="flex items-center justify-between rounded-lg border border-green-500/25 bg-green-500/10 px-3 py-2">
          <span className="text-sm text-green-200">Improving</span>
          <span className="font-semibold text-green-200">
            {isLoading ? '--' : trendSummary.improving}
          </span>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-yellow-500/25 bg-yellow-500/10 px-3 py-2">
          <span className="text-sm text-yellow-200">Stable</span>
          <span className="font-semibold text-yellow-200">
            {isLoading ? '--' : trendSummary.stable}
          </span>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2">
          <span className="text-sm text-red-200">Declining</span>
          <span className="font-semibold text-red-200">
            {isLoading ? '--' : trendSummary.declining}
          </span>
        </div>
      </div>
      <p className="mt-4 text-xs text-white/55">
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
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
      <h3 className="mb-4 text-lg font-semibold text-white">Quick Actions</h3>
      <div className="space-y-2">
        {QUICK_ACTIONS.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-white/80 transition-colors hover:bg-white/10"
          >
            <Icon className="h-4 w-4 text-[#FFCA40]" />
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}
