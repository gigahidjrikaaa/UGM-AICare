'use client';

import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { FiChevronDown, FiChevronUp } from 'react-icons/fi';
import type { CaseListItem, SLAStatus } from '@/types/admin/cases';
import {
  getSeverityClass,
  getSlaColorClass,
  getSlaTooltip,
  getStatusClass,
} from './caseListStyles';

export function SortIcon({ active, order }: { active: boolean; order: 'asc' | 'desc' }) {
  if (!active) return <span className="ml-1 text-white/30">↕</span>;
  return order === 'asc' ? (
    <FiChevronUp className="ml-1 inline text-[#FFCA40]" size={14} />
  ) : (
    <FiChevronDown className="ml-1 inline text-[#FFCA40]" size={14} />
  );
}

function SLAIndicator({
  slaStatus,
  minutesUntil,
}: {
  slaStatus: SLAStatus;
  minutesUntil: number | null;
}) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`h-3 w-3 rounded-full shadow-lg ${getSlaColorClass(slaStatus)}`}
        title={getSlaTooltip(slaStatus, minutesUntil)}
      />
      {slaStatus === 'critical' && minutesUntil !== null && (
        <span className="text-xs font-semibold text-red-400">{minutesUntil}m</span>
      )}
    </div>
  );
}

interface CaseTableRowProps {
  caseItem: CaseListItem;
  onCaseClick: (caseId: string) => void;
}

export const CaseTableRow = React.memo(function CaseTableRow({
  caseItem,
  onCaseClick,
}: CaseTableRowProps) {
  return (
    <tr
      className="group cursor-pointer transition-colors hover:bg-white/5"
      onClick={() => onCaseClick(caseItem.id)}
    >
      <td className="whitespace-nowrap px-4 py-4">
        <SLAIndicator slaStatus={caseItem.sla_status} minutesUntil={caseItem.minutes_until_breach} />
      </td>
      <td className="whitespace-nowrap px-4 py-4">
        <span className={getSeverityClass(caseItem.severity)}>{caseItem.severity}</span>
      </td>
      <td className="whitespace-nowrap px-4 py-4">
        <span className={getStatusClass(caseItem.status)}>
          {caseItem.status.replace('_', ' ')}
        </span>
      </td>
      <td className="whitespace-nowrap px-4 py-4 font-mono text-sm text-white/80">
        {caseItem.user_hash.substring(0, 12)}...
      </td>
      <td className="max-w-xs truncate px-4 py-4 text-sm text-white/80">
        {caseItem.summary_redacted || <span className="italic text-white/40">No summary</span>}
      </td>
      <td className="whitespace-nowrap px-4 py-4 text-sm text-white/80">
        {caseItem.assigned_to || <span className="italic text-white/40">Unassigned</span>}
      </td>
      <td className="whitespace-nowrap px-4 py-4 text-sm">
        {caseItem.latest_triage ? (
          <span
            className={
              caseItem.latest_triage.risk_score >= 0.7
                ? 'font-semibold text-red-400'
                : 'text-white/80'
            }
          >
            {(caseItem.latest_triage.risk_score * 100).toFixed(0)}%
          </span>
        ) : (
          <span className="text-white/40">-</span>
        )}
      </td>
      <td className="whitespace-nowrap px-4 py-4 text-sm text-white/60">
        {formatDistanceToNow(new Date(caseItem.created_at), { addSuffix: true })}
      </td>
      <td className="whitespace-nowrap px-4 py-4 text-sm text-white/60">
        {formatDistanceToNow(new Date(caseItem.updated_at), { addSuffix: true })}
      </td>
      <td className="whitespace-nowrap px-4 py-4 text-sm">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCaseClick(caseItem.id);
          }}
          className="font-medium text-[#FFCA40] transition-colors group-hover:underline hover:text-[#FFD966]"
        >
          View Details
        </button>
      </td>
    </tr>
  );
});
