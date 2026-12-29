'use client';

import { useRouter } from 'next/navigation';
import { FiRefreshCw, FiSearch } from 'react-icons/fi';
import { SOURCE_LABELS } from '../constants';
import type { CaseQueueCounts } from '../types';

interface CasesFiltersHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  filterSeverity: string;
  onSeverityChange: (value: string) => void;
  filterStatus: string;
  onStatusChange: (value: string) => void;
  onRefresh: () => void;
  contextSource: string | null;
  highlightCaseId: string | null;
  onClearContext: () => void;
  queueCounts: CaseQueueCounts;
}

export default function CasesFiltersHeader({
  searchQuery,
  onSearchChange,
  filterSeverity,
  onSeverityChange,
  filterStatus,
  onStatusChange,
  onRefresh,
  contextSource,
  highlightCaseId,
  onClearContext,
  queueCounts,
}: CasesFiltersHeaderProps) {
  const router = useRouter();

  return (
    <>
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F8FAFC] mb-1.5">My Cases</h1>
          <p className="text-sm text-slate-400">
            Owned work queue for accepted cases; new intake is handled in Escalations
          </p>
        </div>
        <div className="w-full md:w-auto flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
          <div className="group flex items-center gap-2 px-3.5 py-2 min-h-10 bg-[#071A42]/90 border border-white/12 rounded-xl min-w-65 focus-within:border-[#FFCA40] focus-within:ring-2 focus-within:ring-[#FFCA40]/25 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]">
            <FiSearch className="w-4 h-4 text-white/40 group-focus-within:text-[#FFCA40] transition-colors duration-150" />
            <input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search case ID, session ID, patient hash, summary"
              className="w-full bg-transparent text-sm text-[#F8FAFC] placeholder:text-white/40 focus:outline-none"
              aria-label="Search cases"
            />
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="min-h-10 px-3.5 py-2 bg-[#071A42]/80 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] border border-white/12 rounded-xl text-sm font-medium text-slate-200 transition-[color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
          >
            <FiRefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <select
            value={filterSeverity}
            onChange={(e) => onSeverityChange(e.target.value)}
            className="min-h-10 px-3 py-2 bg-[#071A42]/90 border border-white/12 rounded-xl text-sm text-[#F8FAFC] outline-none focus:border-[#FFCA40] focus:ring-2 focus:ring-[#FFCA40]/25 [color-scheme:dark]"
            title="Filter by severity level"
          >
            <option value="all" className="bg-[#04112E]">All Severities</option>
            <option value="critical" className="bg-[#04112E]">Critical</option>
            <option value="high" className="bg-[#04112E]">High</option>
            <option value="med" className="bg-[#04112E]">Moderate</option>
            <option value="low" className="bg-[#04112E]">Low</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => onStatusChange(e.target.value)}
            className="min-h-10 px-3 py-2 bg-[#071A42]/90 border border-white/12 rounded-xl text-sm text-[#F8FAFC] outline-none focus:border-[#FFCA40] focus:ring-2 focus:ring-[#FFCA40]/25 [color-scheme:dark]"
            title="Filter by case status"
          >
            <option value="all" className="bg-[#04112E]">All Status</option>
            <option value="new" className="bg-[#04112E]">New</option>
            <option value="in_progress" className="bg-[#04112E]">In Progress</option>
            <option value="waiting" className="bg-[#04112E]">Waiting</option>
            <option value="resolved" className="bg-[#04112E]">Resolved</option>
            <option value="closed" className="bg-[#04112E]">Closed</option>
          </select>
        </div>
      </div>

      {(contextSource || highlightCaseId) && (
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 rounded-xl border border-[#FFCA40]/30 bg-[#FFCA40]/12 p-3.5">
          <div className="text-sm text-[#FFCA40]">
            Arrived from {SOURCE_LABELS[contextSource || ''] || 'another workspace'}
            {highlightCaseId && (
              <span className="text-slate-200">. Highlighting case #{highlightCaseId.substring(0, 8)}.</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClearContext}
            className="self-start md:self-auto px-3 py-1.5 text-xs font-medium rounded-lg border border-white/20 text-slate-200 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.06] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
          >
            Clear context
          </button>
        </div>
      )}

      {queueCounts.intake > 0 && (
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 rounded-xl border border-[#E88D72]/35 bg-[#E88D72]/13 p-3.5">
          <p className="text-sm text-[#F7C6B6]">
            {queueCounts.intake} intake case{queueCounts.intake === 1 ? '' : 's'} still marked as new. Accept them from Escalations to keep ownership explicit.
          </p>
          <button
            type="button"
            onClick={() => router.push('/counselor/escalations')}
            className="self-start md:self-auto px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E88D72]/40 bg-[#E88D72]/15 text-[#F7C6B6] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/25 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]"
          >
            Open Escalations
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-[#04112E]/90 border border-white/10 rounded-2xl p-4">
          <div className="text-2xl font-semibold tabular-nums text-[#F8FAFC]">{queueCounts.active}</div>
          <div className="text-xs text-slate-400 mt-1">Active Handling</div>
        </div>
        <div className="bg-[#04112E]/90 border border-white/10 rounded-2xl p-4">
          <div className="text-2xl font-semibold tabular-nums text-[#F8FAFC]">{queueCounts.waiting}</div>
          <div className="text-xs text-slate-400 mt-1">Waiting Follow-up</div>
        </div>
        <div className="bg-[#04112E]/90 border border-[#E88D72]/32 rounded-2xl p-4">
          <div className="text-2xl font-semibold tabular-nums text-[#E88D72]">{queueCounts.highRiskActive}</div>
          <div className="text-xs text-slate-400 mt-1">High Risk Active</div>
        </div>
        <div className="bg-[#04112E]/90 border border-white/10 rounded-2xl p-4">
          <div className="text-2xl font-semibold tabular-nums text-[#6EC4A7]">{queueCounts.resolved}</div>
          <div className="text-xs text-slate-400 mt-1">Resolved</div>
        </div>
        <div className="bg-[#04112E]/90 border border-white/10 rounded-2xl p-4">
          <div className="text-2xl font-semibold tabular-nums text-[#F8FAFC]">{queueCounts.closed}</div>
          <div className="text-xs text-slate-400 mt-1">Closed</div>
        </div>
      </div>
    </>
  );
}
