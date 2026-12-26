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
    <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-4 sm:p-6 hover:bg-white/10 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
          <div className="shrink-0 mt-1">
            <div
              className={`w-3 h-3 rounded-full ${severityConfig[escalation.severity].icon} ${
                escalation.status === 'new' ? 'animate-pulse' : ''
              }`}
            ></div>
          </div>

          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-sm font-mono text-white/90">
                {escalation.id.substring(0, 8)}...
              </span>
              <span
                className={`px-2 py-0.5 rounded text-xs font-medium border ${severityConfig[escalation.severity].color}`}
              >
                {severityConfig[escalation.severity].label}
              </span>
              <span className="px-2 py-0.5 rounded text-xs font-medium bg-[#75BFFF]/20 text-[#75BFFF]">
                CMA
              </span>
            <span
              className={`px-2 py-0.5 rounded text-xs font-medium ${
                escalation.status === 'new'
                  ? 'bg-yellow-500/20 text-yellow-300'
                  : escalation.status === 'waiting'
                    ? 'bg-orange-500/20 text-orange-300'
                    : 'bg-gray-500/20 text-gray-300'
              }`}
            >
              {escalation.status === 'waiting' ? 'Waiting' : escalation.status}
            </span>
            <div className="flex items-center gap-1.5 text-xs text-white/50">
              <FiClock className="w-3 h-3" />
              {formatEscalationDate(escalation.created_at)}
            </div>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <FiUser className="w-4 h-4 text-white/40" />
              <span className="text-sm font-mono text-white/70">
                {escalation.user_hash.substring(0, 16)}...
              </span>
            </div>
            {escalation.user_email && (
              <div className="flex items-center gap-1.5 text-xs text-white/50">
                <FiMail className="w-3 h-3" />
                {escalation.user_email}
              </div>
            )}
            {escalation.user_phone && (
              <div className="flex items-center gap-1.5 text-xs text-white/50">
                <FiPhone className="w-3 h-3" />
                {escalation.user_phone}
              </div>
            )}
            {escalation.telegram_username && (
              <div className="flex items-center gap-1.5 text-xs text-white/50">
                <FiSend className="w-3 h-3" />
                @{escalation.telegram_username}
              </div>
            )}
          </div>

          {escalation.summary_redacted && (
            <div className="bg-white/5 rounded-lg p-3">
              <p className="text-sm font-medium text-white/90 mb-1">Case Summary:</p>
              <p className="text-sm text-white/70">{escalation.summary_redacted}</p>
            </div>
          )}

          {escalation.sla_breach_at && (
            <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-3">
              <p className="text-xs font-medium text-orange-300 mb-1">SLA Deadline:</p>
              <p className="text-sm text-orange-200/80">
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
              className={`min-h-11 px-4 py-2 bg-[#FFCA40]/20 hover:bg-[#FFCA40]/30 border border-[#FFCA40]/30 rounded-lg text-sm font-medium text-[#FFCA40] transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50 ${FOCUS_RING}`}
            >
              <FiCheckCircle className="w-4 h-4" aria-hidden="true" />
              {isAccepting ? 'Accepting...' : 'Accept Case'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onViewCase(escalation)}
            className={`min-h-11 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/20 rounded-lg text-sm text-white/70 hover:text-white transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] flex items-center justify-center gap-2 whitespace-nowrap ${FOCUS_RING}`}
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
