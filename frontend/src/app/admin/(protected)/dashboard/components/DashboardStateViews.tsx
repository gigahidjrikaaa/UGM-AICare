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
      <div className="relative space-y-5 text-center">
        <div className="relative mx-auto h-14 w-14">
          <div className="absolute inset-0 animate-spin rounded-full border border-white/10 border-t-[#FFCA40] [animation-duration:1.4s]" />
          <div className="absolute inset-2 animate-spin rounded-full border border-white/5 border-b-[#FFCA40]/50 [animation-duration:2.2s] [animation-direction:reverse]" />
        </div>
        <p className="text-sm tracking-wide text-white/50">Calibrating console…</p>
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
          <div className="space-y-5 p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 text-red-300 ring-1 ring-red-500/20">
              <ExclamationTriangleIcon className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-semibold tracking-tight text-white">
                Console offline
              </h3>
              <p className="text-sm leading-relaxed text-white/50">{error}</p>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="group mx-auto flex items-center gap-2 rounded-full bg-[#FFCA40] py-2 pl-6 pr-2 text-sm font-semibold text-[#001D58] transition-[box-shadow,transform] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:shadow-[0_8px_40px_-8px_rgba(255,202,64,0.45)] active:scale-[0.98]"
            >
              Retry connection
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/10 transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:-translate-y-[1px] group-hover:translate-x-0.5">
                <ArrowPathIcon className="h-4 w-4" />
              </span>
            </button>
          </div>
        </Bezel>
      </Reveal>
    </div>
  );
}
