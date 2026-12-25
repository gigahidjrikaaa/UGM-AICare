'use client';

import { useMemo } from 'react';
import { FiTrendingUp, FiZap } from 'react-icons/fi';
import clsx from 'clsx';
import type { ApiKeyStatusResponse, KeySnapshot } from '@/types/admin/apiKeys';

export function ModelUsageChart({ snapshots }: { snapshots: KeySnapshot[] }) {
  const { entries, maxValue } = useMemo(() => {
    const totals: Record<string, number> = {};
    snapshots.forEach((snapshot) => {
      Object.entries(snapshot.requests_by_model).forEach(([model, count]) => {
        totals[model] = (totals[model] || 0) + count;
      });
    });
    const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
    return {
      entries: sorted,
      maxValue: sorted.length > 0 ? sorted[0][1] : 0,
    };
  }, [snapshots]);

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur">
      <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-white/80">
        <FiTrendingUp size={16} className="text-[#FFCA40]" /> Model Usage (Snapshot)
      </div>
      {entries.length === 0 ? (
        <p className="text-xs text-white/40">No model usage recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {entries.map(([model, count]) => {
            const width = maxValue ? Math.round((count / maxValue) * 100) : 0;
            return (
              <div key={model} className="space-y-1">
                <div className="flex items-center justify-between text-xs text-white/60">
                  <span>{model}</span>
                  <span>{count.toLocaleString()}</span>
                </div>
                <div className="h-2 rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#FFCA40]"
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const HISTORY_PALETTE = ['#FFCA40', '#60A5FA', '#34D399', '#F472B6', '#F59E0B'];

export function ModelHistoryChart({
  history,
}: {
  history: ApiKeyStatusResponse['model_history'];
}) {
  if (!history || history.series.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-white/80">
          <FiTrendingUp size={16} className="text-[#FFCA40]" /> Model History (Last Hour)
        </div>
        <p className="text-xs text-white/40">No historical data yet.</p>
      </div>
    );
  }

  const allPoints = history.series.flatMap((s) => s.points.map((p) => p.count));
  const maxValue = Math.max(1, ...allPoints);

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white/80">
            <FiTrendingUp size={16} className="text-[#FFCA40]" /> Model History (Last Hour)
          </h3>
          <p className="text-xs text-white/40">
            Bucketed every {Math.round(history.bucket_seconds / 60)} minutes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] text-white/50">
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1">
            Window: {Math.round(history.window_seconds / 60)}m
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {history.series.map((series, index) => {
          const color = HISTORY_PALETTE[index % HISTORY_PALETTE.length];
          const points = series.points.map((point, i) => {
            const x = (i / Math.max(series.points.length - 1, 1)) * 100;
            const y = 40 - (point.count / maxValue) * 40;
            return `${x},${y}`;
          });

          return (
            <div key={series.model} className="rounded-lg border border-white/10 bg-white/5 p-3">
              <div className="mb-2 flex items-center justify-between text-xs text-white/60">
                <span>{series.model}</span>
                <span>Total: {series.points.reduce((sum, p) => sum + p.count, 0)}</span>
              </div>
              <svg viewBox="0 0 100 40" className="h-10 w-full">
                <polyline fill="none" stroke={color} strokeWidth="2" points={points.join(' ')} />
              </svg>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function FallbackChainViz({ chain }: { chain: string[] }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white/70">
        <FiZap size={16} className="text-[#FFCA40]" />
        Fallback Chain
      </h3>
      <div className="flex flex-wrap items-center gap-2">
        {chain.map((model, i) => {
          const short = model
            .replace('gemini-', '')
            .replace('-preview', '')
            .replace('-lite', ' lite');
          return (
            <div key={model} className="flex items-center gap-2">
              <span
                className={clsx(
                  'rounded-lg border px-3 py-1.5 text-xs font-medium',
                  i === 0
                    ? 'border-[#FFCA40]/40 bg-[#FFCA40]/10 text-[#FFCA40]'
                    : 'border-white/10 bg-white/5 text-white/60',
                )}
              >
                {i === 0 && 'Primary: '}
                {short}
              </span>
              {i < chain.length - 1 && <span className="text-white/20">&rarr;</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
