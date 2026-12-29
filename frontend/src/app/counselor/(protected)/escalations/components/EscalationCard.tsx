'use client';

import { memo } from 'react';
import {
  FiArrowRight,
  FiCheckCircle,
  FiClock,
  FiMail,
  FiPhone,
  FiSend,
  FiUser,
} from 'react-icons/fi';
import { formatEscalationDate, severityConfig } from '../utils';
import { FOCUS_RING } from '@/components/ui/a11y';
import type { Escalation } from '../types';

interface EscalationCardProps {
  escalation: Escalation;
  isAccepting: boolean;
  onAccept: (escalationId: string) => void;
  onViewCase: (escalation: Escalation) => void;
}

const EscalationCard = memo(function EscalationCard({
  escalation,
  isAccepting,
  onAccept,
  onViewCase,
}: EscalationCardProps) {
  return (
    <div className="bg-[#04112E]/90 border border-white/10 rounded-2xl p-4 sm:p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)] transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/20 motion-reduce:transition-none">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
          <div className="shrink-0 mt-1.5">
            <div
              className={`w-2.5 h-2.5 rounded-full ${severityConfig[escalation.severity].icon} ${
                escalation.status === 'new' ? 'animate-pulse motion-reduce:animate-none' : ''
              }`}
            />
          </div>

          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-sm font-mono tabular-nums text-[#F8FAFC]">
                {escalation.id.substring(0, 8)}...
              </span>
              <span
                className={`px-2 py-0.5 rounded-lg text-[11px] font-medium border ${severityConfig[escalation.severity].color}`}
              >
                {severityConfig[escalation.severity].label}
              </span>
              <span className="px-2 py-0.5 rounded-lg text-[11px] font-medium border border-[#8BB8E8]/28 bg-[#8BB8E8]/12 text-[#8BB8E8]">
                CMA
              </span>
              <span
                className={`px-2 py-0.5 rounded-lg text-[11px] font-medium border ${
                  escalation.status === 'new'
                    ? 'border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]'
                    : escalation.status === 'waiting'
                      ? 'border-[#E88D72]/30 bg-[#E88D72]/13 text-[#E88D72]'
                      : 'border-white/10 bg-white/[0.04] text-slate-300'
                }`}
              >
                {escalation.status === 'waiting' ? 'Waiting' : escalation.status}
              </span>
              <div className="flex items-center gap-1.5 text-xs text-slate-400 tabular-nums">
                <FiClock className="w-3 h-3" />
                {formatEscalationDate(escalation.created_at)}
              </div>
            </div>

            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <FiUser className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-sm font-mono text-slate-300">
                  {escalation.user_hash.substring(0, 16)}...
                </span>
              </div>
              {escalation.user_email && (
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <FiMail className="w-3 h-3" />
                  {escalation.user_email}
                </div>
              )}
              {escalation.user_phone && (
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <FiPhone className="w-3 h-3" />
                  {escalation.user_phone}
                </div>
              )}
              {escalation.telegram_username && (
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <FiSend className="w-3 h-3" />
                  @{escalation.telegram_username}
                </div>
              )}
            </div>

            {escalation.summary_redacted && (
              <div className="bg-[#021029]/70 rounded-xl p-3.5">
                <p className="text-xs font-medium text-slate-400 mb-1">Case Summary</p>
                <p className="text-sm text-[#EFE6D5] leading-relaxed">{escalation.summary_redacted}</p>
              </div>
            )}

            {escalation.sla_breach_at && (
              <div className="bg-[#E88D72]/12 border border-[#E88D72]/30 rounded-xl p-3">
                <p className="text-xs font-medium text-[#E88D72] mb-0.5">SLA Deadline</p>
                <p className="text-sm tabular-nums text-[#F7C6B6]">
                  {new Date(escalation.sla_breach_at).toLocaleString()}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col gap-2 w-full sm:w-auto">
          {(escalation.status === 'new' || escalation.status === 'waiting') && (
            <button
              type="button"
              onClick={() => onAccept(escalation.id)}
              disabled={isAccepting}
              className={`min-h-11 px-4 py-2 bg-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] rounded-xl text-sm font-semibold text-[#000B1F] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-55 ${FOCUS_RING}`}
            >
              <FiCheckCircle className="w-4 h-4" aria-hidden="true" />
              {isAccepting ? 'Accepting...' : 'Accept Case'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onViewCase(escalation)}
            className={`min-h-11 px-4 py-2 bg-transparent [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/35 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] border border-white/20 rounded-xl text-sm font-medium text-slate-200 transition-[color,border-color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none flex items-center justify-center gap-2 whitespace-nowrap ${FOCUS_RING}`}
          >
            <FiArrowRight className="w-4 h-4" aria-hidden="true" />
            View in Cases
          </button>
        </div>
      </div>
    </div>
  );
});

export default EscalationCard;
