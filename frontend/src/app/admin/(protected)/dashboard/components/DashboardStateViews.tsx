'use client';

import type { ReactNode } from 'react';
import {
  ArrowPathIcon,
  BellAlertIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import {
  AmbientLayer,
  Bezel,
  Reveal,
} from '@/components/admin/dashboard/primitives';
import type { DashboardKPIs } from '@/types/admin/dashboard';

export interface DashboardCardModel {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    direction: 'up' | 'down';
    value: number;
  };
  icon: ReactNode;
  severity: 'critical' | 'warning' | 'success' | 'info';
}

export function buildCriticalStatusCards(kpis: DashboardKPIs): DashboardCardModel[] {
  return [
    {
      title: 'Critical Cases',
      value: kpis.active_critical_cases,
      subtitle: 'Requiring immediate attention',
      icon: <ExclamationTriangleIcon className="h-5 w-5" />,
      severity: kpis.active_critical_cases > 0 ? 'critical' : 'success',
    },
    {
      title: 'SLA Breaches',
      value: kpis.sla_breach_count,
      subtitle: 'Cases past response deadline',
      icon: <BellAlertIcon className="h-5 w-5" />,
      severity: kpis.sla_breach_count > 0 ? 'warning' : 'success',
    },
  ];
}

export function DashboardLoadingView() {
  return (
    <div className="relative flex min-h-[60vh] items-center justify-center">
      <AmbientLayer />
      <div role="status" aria-live="polite" className="relative space-y-4 text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-[#FFCA40] motion-reduce:animate-none" />
        <p className="text-sm text-slate-400">Calibrating console…</p>
      </div>
    </div>
  );
}

export function DashboardErrorView({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}) {
  return (
    <div className="relative flex min-h-[60vh] items-center justify-center px-4">
      <AmbientLayer />
      <Reveal className="relative w-full max-w-md">
        <Bezel>
          <div role="alert" className="space-y-5 p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#E88D72]/35 bg-[#E88D72]/13 text-[#E88D72]">
              <ExclamationTriangleIcon className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-semibold tracking-tight text-[#F8FAFC]">
                Console offline
              </h3>
              <p className="text-sm leading-relaxed text-slate-400">{error}</p>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="mx-auto min-h-11 inline-flex items-center gap-2 rounded-xl bg-[#FFCA40] px-5 py-2.5 text-sm font-semibold text-[#000B1F] shadow-[0_8px_24px_-12px_rgba(255,202,64,0.55)] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
            >
              <ArrowPathIcon className="h-4 w-4" aria-hidden="true" />
              Retry connection
            </button>
          </div>
        </Bezel>
      </Reveal>
    </div>
  );
}
