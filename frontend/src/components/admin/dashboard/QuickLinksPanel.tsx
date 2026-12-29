'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  UsersIcon,
  ChatBubbleLeftRightIcon,
  ExclamationTriangleIcon,
  HeartIcon,
  ChartBarIcon,
  CpuChipIcon,
  Cog6ToothIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';

interface QuickLinkItem {
  href: string;
  label: string;
  description: string;
  icon: ReactNode;
}

const QUICK_LINKS: QuickLinkItem[] = [
  {
    href: '/admin/cases',
    label: 'Cases',
    description: 'Manage high-priority and active mental health cases',
    icon: <ExclamationTriangleIcon className="h-4 w-4 text-[#E88D72]" aria-hidden="true" />,
  },
  {
    href: '/admin/conversations',
    label: 'Conversations',
    description: 'Review user-agent interactions and escalation logs',
    icon: <ChatBubbleLeftRightIcon className="h-4 w-4 text-[#8BB8E8]" aria-hidden="true" />,
  },
  {
    href: '/admin/users',
    label: 'Users',
    description: 'Inspect user cohorts and account-level diagnostics',
    icon: <UsersIcon className="h-4 w-4 text-[#8BB8E8]" aria-hidden="true" />,
  },
  {
    href: '/admin/screening',
    label: 'Screening',
    description: 'Track intake quality, triage rate, and screening outcomes',
    icon: <HeartIcon className="h-4 w-4 text-[#6EC4A7]" aria-hidden="true" />,
  },
  {
    href: '/admin/insights',
    label: 'Insights',
    description: 'Access generated reports and intervention recommendations',
    icon: <ChartBarIcon className="h-4 w-4 text-[#FFCA40]" aria-hidden="true" />,
  },
  {
    href: '/admin/langgraph',
    label: 'LangGraph',
    description: 'Monitor agent health, parse failures, and system alerts',
    icon: <CpuChipIcon className="h-4 w-4 text-[#8BB8E8]" aria-hidden="true" />,
  },
  {
    href: '/admin/autopilot',
    label: 'Autopilot',
    description: 'Audit queued actions, approvals, and automation outcomes',
    icon: <SparklesIcon className="h-4 w-4 text-[#6EC4A7]" aria-hidden="true" />,
  },
  {
    href: '/admin/api-keys',
    label: 'API Keys & Models',
    description: 'Monitor key rotation health and switch the active AI model',
    icon: <Cog6ToothIcon className="h-4 w-4 text-slate-300" aria-hidden="true" />,
  },
];

export function QuickLinksPanel() {
  return (
    <section
      aria-label="Admin quick links"
      className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]"
    >
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight text-[#F8FAFC]">Admin Features</h2>
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
          Fast navigation
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {QUICK_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`group flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#021029]/70 p-3.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/20 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
          >
            <div className="flex min-w-0 items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#071A42]/80">
                {link.icon}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#F8FAFC]">{link.label}</div>
                <p className="mt-0.5 truncate text-xs text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-slate-300">
                  {link.description}
                </p>
              </div>
            </div>

            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[#FFCA40]">
              <svg viewBox="0 0 12 12" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                <path
                  d="M3 9L9 3M9 3H4.5M9 3v4.5"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
