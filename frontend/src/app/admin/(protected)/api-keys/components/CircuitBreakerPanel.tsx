'use client';

import { useMemo } from 'react';
import { FiActivity } from 'react-icons/fi';
import clsx from 'clsx';
import type { ApiKeyStatusResponse } from '@/types/admin/apiKeys';
import { timeAgoFromEpoch } from '../utils';

export function CircuitBreakerPanel({
  payload,
}: {
  payload: ApiKeyStatusResponse['circuit_breakers'];
}) {
  const models = useMemo(
    () =>
      [...payload.models].sort((a, b) => {
        if (a.is_open === b.is_open) return a.model.localeCompare(b.model);
        return a.is_open ? -1 : 1;
      }),
    [payload.models],
  );

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white/80">
            <FiActivity size={16} className="text-[#FFCA40]" /> Circuit Breakers
          </h3>
          <p className="text-xs text-white/40">
            Open breakers route traffic away from unstable models.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-white/60">
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1">
            Models: {payload.summary.total_models}
          </span>
          <span
            className={clsx(
              'rounded-md border px-2 py-1',
              payload.summary.open_models > 0
                ? 'border-red-500/40 bg-red-500/10 text-red-200'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
            )}
          >
            Open: {payload.summary.open_models}
          </span>
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1">
            Opens: {payload.summary.total_opens}
          </span>
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1">
            Closes: {payload.summary.total_closes}
          </span>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {models.map((model) => (
          <div
            key={model.model}
            className={clsx(
              'rounded-lg border px-4 py-3',
              model.is_open
                ? 'border-red-500/40 bg-red-500/10'
                : 'border-white/10 bg-white/5',
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-white/80">{model.model}</span>
              <span
                className={clsx(
                  'rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                  model.is_open
                    ? 'bg-red-500/20 text-red-200'
                    : 'bg-emerald-500/20 text-emerald-200',
                )}
              >
                {model.is_open ? 'Open' : 'Closed'}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-white/50">
              <span>Failures: {model.failures_in_window}</span>
              <span>Remaining: {Math.ceil(model.open_remaining_s)}s</span>
              <span>Last Open: {timeAgoFromEpoch(model.last_opened_at)}</span>
              <span>Last Close: {timeAgoFromEpoch(model.last_closed_at)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
