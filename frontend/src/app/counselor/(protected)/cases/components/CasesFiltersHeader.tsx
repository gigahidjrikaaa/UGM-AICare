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
          <h1 className="text-3xl font-bold text-white mb-2">My Cases</h1>
          <p className="text-white/60">
            Owned work queue for accepted cases; new intake is handled in Escalations
          </p>
        </div>
        <div className="w-full md:w-auto flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-2 bg-white/10 border border-white/20 rounded-lg min-w-65">
            <FiSearch className="w-4 h-4 text-white/60" />
            <input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search case ID, session ID, patient hash, summary"
              className="w-full bg-transparent text-sm text-white placeholder:text-white/50 focus:outline-none"
              aria-label="Search cases"
            />
          </div>
          <button
            onClick={onRefresh}
            className="px-3 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg text-sm text-white transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] flex items-center gap-2"
          >
            <FiRefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <select
            value={filterSeverity}
            onChange={(e) => onSeverityChange(e.target.value)}
            className="px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-sm text-white focus:border-[#FFCA40] focus:ring-1 focus:ring-[#FFCA40]"
            title="Filter by severity level"
          >
            <option value="all" className="bg-[#001d58]">All Severities</option>
            <option value="critical" className="bg-[#001d58]">Critical</option>
            <option value="high" className="bg-[#001d58]">High</option>
            <option value="med" className="bg-[#001d58]">Moderate</option>
            <option value="low" className="bg-[#001d58]">Low</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => onStatusChange(e.target.value)}
            className="px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-sm text-white focus:border-[#FFCA40] focus:ring-1 focus:ring-[#FFCA40]"
            title="Filter by case status"
          >
            <option value="all" className="bg-[#001d58]">All Status</option>
            <option value="new" className="bg-[#001d58]">New</option>
            <option value="in_progress" className="bg-[#001d58]">In Progress</option>
            <option value="waiting" className="bg-[#001d58]">Waiting</option>
            <option value="resolved" className="bg-[#001d58]">Resolved</option>
            <option value="closed" className="bg-[#001d58]">Closed</option>
          </select>
        </div>
      </div>

      {(contextSource || highlightCaseId) && (
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 rounded-xl border border-[#FFCA40]/30 bg-[#FFCA40]/10 p-3">
          <div className="text-sm text-[#FFE9A6]">
            Arrived from {SOURCE_LABELS[contextSource || ''] || 'another workspace'}
            {highlightCaseId && (
              <span className="text-white/80">. Highlighting case #{highlightCaseId.substring(0, 8)}.</span>
            )}
          </div>
          <button
            onClick={onClearContext}
            className="self-start md:self-auto px-3 py-1.5 text-xs font-medium rounded-md border border-white/20 text-white/80 hover:bg-white/10"
          >
            Clear context
          </button>
        </div>
      )}

      {queueCounts.intake > 0 && (
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 rounded-xl border border-orange-400/30 bg-orange-500/10 p-3">
          <p className="text-sm text-orange-100">
            {queueCounts.intake} intake case{queueCounts.intake === 1 ? '' : 's'} still marked as new. Accept them from Escalations to keep ownership explicit.
          </p>
          <button
            onClick={() => router.push('/counselor/escalations')}
            className="self-start md:self-auto px-3 py-1.5 text-xs font-medium rounded-md border border-orange-300/40 text-orange-100 hover:bg-orange-400/10"
          >
            Open Escalations
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">{queueCounts.active}</div>
          <div className="text-xs text-white/60 mt-1">Active Handling</div>
        </div>
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">{queueCounts.waiting}</div>
          <div className="text-xs text-white/60 mt-1">Waiting Follow-up</div>
        </div>
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4">
          <div className="text-2xl font-bold text-red-400">{queueCounts.highRiskActive}</div>
          <div className="text-xs text-white/60 mt-1">High Risk Active</div>
        </div>
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4">
          <div className="text-2xl font-bold text-emerald-400">{queueCounts.resolved}</div>
          <div className="text-xs text-white/60 mt-1">Resolved</div>
        </div>
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">{queueCounts.closed}</div>
          <div className="text-xs text-white/60 mt-1">Closed</div>
        </div>
      </div>
    </>
  );
}
