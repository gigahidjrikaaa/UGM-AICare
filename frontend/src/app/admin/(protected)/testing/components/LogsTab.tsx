'use client';

import { FiActivity, FiRefreshCw } from 'react-icons/fi';

interface LogsTabProps {
  logContains: string;
  loadingLogs: boolean;
  autoRefreshLogs: boolean;
  onLogContainsChange: (value: string) => void;
  onRefreshLogs: () => void;
  onToggleAutoRefresh: () => void;
}

export function LogsTab({
  logContains,
  loadingLogs,
  autoRefreshLogs,
  onLogContainsChange,
  onRefreshLogs,
  onToggleAutoRefresh,
}: LogsTabProps) {
  return (
    <div className="mt-4 rounded-lg border border-white/10 bg-white/5 p-3">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/70">
        Log Controls
      </h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <label className="text-xs text-white/60 sm:col-span-2">
          Filter contains
          <input
            value={logContains}
            onChange={(event) => onLogContainsChange(event.target.value)}
            placeholder="error | autopilot | proof"
            className="mt-1 w-full rounded-md border border-white/20 bg-[#001D58] px-2 py-1.5 text-sm text-white"
          />
        </label>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onRefreshLogs}
            disabled={loadingLogs}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm text-white disabled:opacity-50"
          >
            <FiRefreshCw className={loadingLogs ? 'animate-spin' : ''} /> Refresh Logs
          </button>
          <button
            type="button"
            onClick={onToggleAutoRefresh}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm text-white"
          >
            <FiActivity /> Auto Refresh: {autoRefreshLogs ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    </div>
  );
}
