'use client';

import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { StatusChip, type ChipTone } from '@/components/ui/admin/kit';
import type { CaseDetailResponse } from '@/types/admin/cases';

export function severityTone(severity: string): ChipTone {
  if (severity === 'critical') return 'red';
  if (severity === 'high') return 'orange';
  if (severity === 'med') return 'amber';
  return 'blue';
}

export function CaseOverviewCard({ caseDetail }: { caseDetail: CaseDetailResponse }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-wide text-white/50">Case ID</p>
          <p className="font-mono text-white/90">{caseDetail.id}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-white/50">User Hash</p>
          <p className="font-mono text-white/90">{caseDetail.user_hash}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-white/50">Status</p>
          <StatusChip status={caseDetail.status} className="mt-0.5" />
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-white/50">Severity</p>
          <StatusChip
            tone={severityTone(caseDetail.severity)}
            label={caseDetail.severity}
            className="mt-0.5"
          />
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-white/50">Assigned To</p>
          <p className="text-white/90">
            {caseDetail.assigned_to || <span className="italic text-white/40">Unassigned</span>}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-white/50">SLA Status</p>
          <div className="flex items-center gap-2">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${
                caseDetail.sla_status === 'breached'
                  ? 'bg-red-500'
                  : caseDetail.sla_status === 'critical'
                    ? 'animate-pulse bg-red-400'
                    : caseDetail.sla_status === 'warning'
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
              }`}
            />
            <span className="text-white/90">
              {caseDetail.sla_status}
              {caseDetail.minutes_until_breach !== null && ` (${caseDetail.minutes_until_breach}m)`}
            </span>
          </div>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-white/50">Created</p>
          <p className="text-white/90">
            {formatDistanceToNow(new Date(caseDetail.created_at), { addSuffix: true })}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-white/50">Last Updated</p>
          <p className="text-white/90">
            {formatDistanceToNow(new Date(caseDetail.updated_at), { addSuffix: true })}
          </p>
        </div>
        {caseDetail.summary_redacted && (
          <div className="md:col-span-2">
            <p className="mb-1 text-xs uppercase tracking-wide text-white/50">Summary</p>
            <p className="text-white/90">{caseDetail.summary_redacted}</p>
          </div>
        )}
      </div>
    </div>
  );
}
