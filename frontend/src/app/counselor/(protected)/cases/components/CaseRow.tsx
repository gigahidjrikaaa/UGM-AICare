'use client';

import { memo, type Ref } from 'react';
import { FiClock, FiEye, FiMail, FiPhone, FiSend, FiUser } from 'react-icons/fi';
import {
  formatCaseDate,
  isCaseReceivable,
  isCaseResolvable,
  openCaseEmail,
  openCaseTelegram,
  openCaseWhatsApp,
  severityColors,
  statusColors,
} from '../constants';
import type { Case } from '../types';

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
      className={`transition-colors ${
        isHighlighted
          ? 'bg-[#FFCA40]/15 ring-1 ring-inset ring-[#FFCA40]/50'
          : 'hover:bg-white/5'
      }`}
    >
      <td className="px-4 py-4 whitespace-nowrap">
        <span className="text-sm font-mono text-white/90">{caseItem.id.substring(0, 8)}...</span>
      </td>
      <td className="px-4 py-4 whitespace-nowrap">
        <div className="flex items-center gap-2">
          <FiUser className="w-3 h-3 text-white/40" />
          <span className="text-xs font-mono text-white/70">
            {caseItem.user_hash.substring(0, 12)}...
          </span>
        </div>
      </td>
      <td className="px-4 py-4 text-center whitespace-nowrap">
        <span
          className={`px-2 py-1 rounded text-xs font-medium border ${severityColors[caseItem.severity]}`}
        >
          {caseItem.severity}
        </span>
      </td>
      <td className="px-4 py-4 text-center whitespace-nowrap">
        <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[caseItem.status]}`}>
          {caseItem.status.replace('_', ' ')}
        </span>
      </td>
      <td className="px-4 py-4 max-w-xs">
        <p className="text-sm text-white/80 line-clamp-2">
          {caseItem.summary_redacted || 'No summary available'}
        </p>
      </td>
      <td className="px-4 py-4 whitespace-nowrap">
        {caseItem.sla_breach_at ? (
          <div className="flex items-center gap-1.5 text-xs text-orange-400">
            <FiClock className="w-3 h-3" />
            {formatCaseDate(caseItem.sla_breach_at)}
          </div>
        ) : (
          <span className="text-xs text-white/40">N/A</span>
        )}
      </td>
      <td className="px-4 py-4 whitespace-nowrap">
        <div className="flex items-center gap-1.5 text-xs text-white/60">
          <FiClock className="w-3 h-3" />
          {formatCaseDate(caseItem.updated_at)}
        </div>
      </td>
      <td className="px-4 py-4 whitespace-nowrap text-right">
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => openCaseWhatsApp(caseItem)}
            disabled={!caseItem.user_phone}
            className="px-2 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs text-white/70 hover:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            title={caseItem.user_phone ? 'Contact via WhatsApp' : 'No phone number on file'}
          >
            <FiPhone className="w-3 h-3" />
          </button>
          <button
            onClick={() => openCaseEmail(caseItem)}
            disabled={!caseItem.user_email}
            className="px-2 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs text-white/70 hover:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            title={caseItem.user_email ? 'Contact via Email' : 'No email on file'}
          >
            <FiMail className="w-3 h-3" />
          </button>
          <button
            onClick={() => openCaseTelegram(caseItem)}
            disabled={!caseItem.telegram_username}
            className="px-2 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs text-white/70 hover:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            title={caseItem.telegram_username ? 'Contact via Telegram' : 'No Telegram username on file'}
          >
            <FiSend className="w-3 h-3" />
          </button>
          {isCaseReceivable(caseItem) && (
            <button
              onClick={() => onAccept(caseItem)}
              disabled={isActing}
              className="px-3 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 rounded text-xs font-medium text-emerald-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Accept
            </button>
          )}
          {isCaseResolvable(caseItem) && (
            <button
              onClick={() => onOpenDetails(caseItem.id)}
              className="px-3 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 rounded text-xs font-medium text-emerald-300 transition-all"
              title="Open case to record the resolution"
            >
              Resolve
            </button>
          )}
          <button
            onClick={() => onOpenDetails(caseItem.id)}
            className="px-3 py-1 bg-[#FFCA40]/20 hover:bg-[#FFCA40]/30 border border-[#FFCA40]/30 rounded text-xs font-medium text-[#FFCA40] transition-all flex items-center gap-1"
            title="View risk assessment transparency"
          >
            <FiEye className="w-3 h-3" />
            {caseItem.status === 'in_progress' || caseItem.status === 'waiting' ? 'Resume' : 'View'}
          </button>
        </div>
      </td>
    </tr>
  );
});

export default CaseRow;
