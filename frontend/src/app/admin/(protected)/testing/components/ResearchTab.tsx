'use client';

import {
  FiActivity,
  FiAlertTriangle,
  FiBookOpen,
  FiLayers,
} from 'react-icons/fi';

interface ResearchTabProps {
  disabledAction: boolean;
  onRunRQ1: () => void;
  onRunRQ2: () => void;
  onRunRQ3Generate: () => void;
  onRunRQ3Privacy: () => void;
}

export function ResearchTab({
  disabledAction,
  onRunRQ1,
  onRunRQ2,
  onRunRQ3Generate,
  onRunRQ3Privacy,
}: ResearchTabProps) {
  return (
    <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
      <button
        type="button"
        onClick={onRunRQ1}
        disabled={disabledAction}
        className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-300 disabled:opacity-50"
      >
        <FiBookOpen /> RQ1 Batch
      </button>
      <button
        type="button"
        onClick={onRunRQ2}
        disabled={disabledAction}
        className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-400/30 bg-blue-400/10 px-3 py-2 text-sm text-blue-300 disabled:opacity-50"
      >
        <FiLayers /> RQ2 Orchestration
      </button>
      <button
        type="button"
        onClick={onRunRQ3Generate}
        disabled={disabledAction}
        className="inline-flex items-center justify-center gap-2 rounded-lg border border-purple-400/30 bg-purple-400/10 px-3 py-2 text-sm text-purple-300 disabled:opacity-50"
      >
        <FiActivity /> RQ3 Generate
      </button>
      <button
        type="button"
        onClick={onRunRQ3Privacy}
        disabled={disabledAction}
        className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-sm text-amber-300 disabled:opacity-50"
      >
        <FiAlertTriangle /> RQ3 Privacy
      </button>
    </div>
  );
}
