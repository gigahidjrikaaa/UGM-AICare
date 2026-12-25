'use client';

import type { FullUserFlowSimulationResponse } from '@/services/adminTestingApi';

export function FullFlowResultCard({
  result,
}: {
  result: FullUserFlowSimulationResponse;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/70">
        Latest Full Flow Result
      </h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
        <div className="rounded-lg border border-white/10 bg-black/20 p-3">
          <p className="text-xs text-white/50">Escalated</p>
          <p
            className={`mt-1 text-sm font-semibold ${
              result.escalation_triggered ? 'text-amber-300' : 'text-emerald-300'
            }`}
          >
            {result.escalation_triggered ? 'YES' : 'NO'}
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/20 p-3">
          <p className="text-xs text-white/50">Case ID</p>
          <p className="mt-1 text-sm font-semibold text-white break-all">
            {result.case_id ?? '-'}
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/20 p-3">
          <p className="text-xs text-white/50">Assigned Counselor</p>
          <p className="mt-1 text-sm font-semibold text-white">
            {result.assigned_counselor_name ?? 'Unassigned'}
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/20 p-3">
          <p className="text-xs text-white/50">Counselor Visibility</p>
          <p
            className={`mt-1 text-sm font-semibold ${
              result.counselor_can_see_case ? 'text-emerald-300' : 'text-red-300'
            }`}
          >
            {result.counselor_can_see_case ? 'VISIBLE' : 'NOT VISIBLE'}
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/20 p-3">
          <p className="text-xs text-white/50">Autopilot Actions</p>
          <p className="mt-1 text-sm font-semibold text-white">
            {result.autopilot_actions.length}
          </p>
        </div>
      </div>
      {result.notes.length > 0 && (
        <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3">
          <p className="text-xs text-white/50">Notes</p>
          <ul className="mt-1 list-disc pl-4 text-xs text-white/80 space-y-1">
            {result.notes.map((note, index) => (
              <li key={`${index}-${note.slice(0, 16)}`}>{note}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
