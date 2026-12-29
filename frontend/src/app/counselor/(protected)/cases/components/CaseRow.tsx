'use client';

import { memo, type Ref } from 'react';
import { FiClock, FiEye, FiMail, FiPhone, FiSend, FiUser } from 'react-icons/fi';
import { FOCUS_RING } from '@/components/ui/a11y';
import {
  formatCaseDate,
  isCaseReceivable,
  isCaseResolvable,
  openCaseEmail,
  openCaseTelegram,
  openCaseWhatsApp,
} from '../constants';
import type { Case } from '../types';

const MINERAL_SEVERITY: Record<Case['severity'], string> = {
  critical: 'bg-[#E88D72]/15 text-[#F7C6B6] border-[#E88D72]/40',
  high: 'bg-[#E88D72]/12 text-[#E88D72] border-[#E88D72]/30',
  med: 'bg-[#FFCA40]/12 text-[#FFCA40] border-[#FFCA40]/30',
  low: 'bg-[#8BB8E8]/12 text-[#8BB8E8] border-[#8BB8E8]/28',
};

const MINERAL_STATUS: Record<Case['status'], string> = {
  new: 'bg-[#8BB8E8]/12 text-[#8BB8E8] border border-[#8BB8E8]/28',
  in_progress: 'bg-[#FFCA40]/12 text-[#FFCA40] border border-[#FFCA40]/30',
  waiting: 'bg-[#E88D72]/12 text-[#E88D72] border border-[#E88D72]/28',
  resolved: 'bg-[#6EC4A7]/12 text-[#6EC4A7] border border-[#6EC4A7]/30',
  closed: 'bg-white/[0.04] text-slate-300 border border-white/10',
};

interface CaseRowProps {
  caseItem: Case;
  isHighlighted: boolean;
  highlightedRowRef?: Ref<HTMLTableRowElement>;
  isActing: boolean;
  onAccept: (caseItem: Case) => void;
  onOpenDetails: (caseId: string) => void;
}

const CaseRow = memo(function CaseRow({
  caseItem,
  isHighlighted,
  highlightedRowRef,
  isActing,
  onAccept,
  onOpenDetails,
}: CaseRowProps) {
  return (
    <tr
      ref={isHighlighted ? highlightedRowRef : undefined}
      className={`transition-colors duration-150 ${
        isHighlighted
          ? 'bg-[#FFCA40]/12 ring-1 ring-inset ring-[#FFCA40]/40'
          : '[@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.03]'
      }`}
    >
      <td className="px-4 py-4 whitespace-nowrap">
        <span className="text-sm font-mono tabular-nums text-[#F8FAFC]">{caseItem.id.substring(0, 8)}...</span>
      </td>
      <td className="px-4 py-4 whitespace-nowrap">
        <div className="flex items-center gap-2">
          <FiUser className="w-3 h-3 text-slate-400" />
          <span className="text-xs font-mono text-slate-300">
            {caseItem.user_hash.substring(0, 12)}...
          </span>
        </div>
      </td>
      <td className="px-4 py-4 text-center whitespace-nowrap">
        <span
          className={`px-2 py-0.5 rounded-lg text-[11px] font-medium border ${MINERAL_SEVERITY[caseItem.severity]}`}
        >
          {caseItem.severity}
        </span>
      </td>
      <td className="px-4 py-4 text-center whitespace-nowrap">
        <span className={`px-2 py-0.5 rounded-lg text-[11px] font-medium ${MINERAL_STATUS[caseItem.status]}`}>
          {caseItem.status.replace('_', ' ')}
        </span>
      </td>
      <td className="px-4 py-4 max-w-xs">
        <p className="text-sm text-slate-300 line-clamp-2">
          {caseItem.summary_redacted || 'No summary available'}
        </p>
      </td>
      <td className="px-4 py-4 whitespace-nowrap">
        {caseItem.sla_breach_at ? (
          <div className="flex items-center gap-1.5 text-xs tabular-nums text-[#E88D72]">
            <FiClock className="w-3 h-3" />
            {formatCaseDate(caseItem.sla_breach_at)}
          </div>
        ) : (
          <span className="text-xs text-slate-500">N/A</span>
        )}
      </td>
      <td className="px-4 py-4 whitespace-nowrap">
        <div className="flex items-center gap-1.5 text-xs tabular-nums text-slate-400">
          <FiClock className="w-3 h-3" />
          {formatCaseDate(caseItem.updated_at)}
        </div>
      </td>
      <td className="px-4 py-4 whitespace-nowrap text-right">
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => openCaseWhatsApp(caseItem)}
            disabled={!caseItem.user_phone}
            aria-label={caseItem.user_phone ? 'Contact via WhatsApp' : 'No phone number on file'}
            className={`min-h-10 min-w-10 inline-flex items-center justify-center p-2 bg-[#071A42]/70 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 border border-white/10 rounded-xl text-xs text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] transition-[color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none disabled:opacity-40 disabled:cursor-not-allowed ${FOCUS_RING}`}
            title={caseItem.user_phone ? 'Contact via WhatsApp' : 'No phone number on file'}
          >
            <FiPhone className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => openCaseEmail(caseItem)}
            disabled={!caseItem.user_email}
            aria-label={caseItem.user_email ? 'Contact via Email' : 'No email on file'}
            className={`min-h-10 min-w-10 inline-flex items-center justify-center p-2 bg-[#071A42]/70 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 border border-white/10 rounded-xl text-xs text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] transition-[color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none disabled:opacity-40 disabled:cursor-not-allowed ${FOCUS_RING}`}
            title={caseItem.user_email ? 'Contact via Email' : 'No email on file'}
          >
            <FiMail className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => openCaseTelegram(caseItem)}
            disabled={!caseItem.telegram_username}
            aria-label={caseItem.telegram_username ? 'Contact via Telegram' : 'No Telegram username on file'}
            className={`min-h-10 min-w-10 inline-flex items-center justify-center p-2 bg-[#071A42]/70 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 border border-white/10 rounded-xl text-xs text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] transition-[color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none disabled:opacity-40 disabled:cursor-not-allowed ${FOCUS_RING}`}
            title={caseItem.telegram_username ? 'Contact via Telegram' : 'No Telegram username on file'}
          >
            <FiSend className="w-4 h-4" aria-hidden="true" />
          </button>
          {isCaseReceivable(caseItem) && (
            <button
              type="button"
              onClick={() => onAccept(caseItem)}
              disabled={isActing}
              className={`min-h-10 px-3 py-2 bg-[#6EC4A7]/12 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#6EC4A7]/22 border border-[#6EC4A7]/30 rounded-xl text-xs font-medium text-[#6EC4A7] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
            >
              Accept
            </button>
          )}
          {isCaseResolvable(caseItem) && (
            <button
              type="button"
              onClick={() => onOpenDetails(caseItem.id)}
              className={`min-h-10 px-3 py-2 bg-[#6EC4A7]/12 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#6EC4A7]/22 border border-[#6EC4A7]/30 rounded-xl text-xs font-medium text-[#6EC4A7] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none ${FOCUS_RING}`}
              title="Open case to record the resolution"
            >
              Resolve
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenDetails(caseItem.id)}
            className={`min-h-10 px-3 py-2 bg-[#FFCA40]/12 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFCA40]/22 border border-[#FFCA40]/30 rounded-xl text-xs font-semibold text-[#FFCA40] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none flex items-center gap-1.5 ${FOCUS_RING}`}
            title="View risk assessment transparency"
          >
            <FiEye className="w-3.5 h-3.5" aria-hidden="true" />
            {caseItem.status === 'in_progress' || caseItem.status === 'waiting' ? 'Resume' : 'View'}
          </button>
        </div>
      </td>
    </tr>
  );
});

export default CaseRow;
