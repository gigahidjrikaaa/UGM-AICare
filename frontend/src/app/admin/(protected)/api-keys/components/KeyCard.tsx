'use client';

import { memo, useMemo } from 'react';
import { FiClock, FiServer } from 'react-icons/fi';
import clsx from 'clsx';
import type { KeySnapshot } from '@/types/admin/apiKeys';
import { healthColors, healthDot, keyHealth, timeAgo } from '../utils';

function ModelBadge({ model, count }: { model: string; count: number }) {
  const short = model
    .replace('gemini-', '')
    .replace('-preview', '')
    .replace('-lite', ' lite');
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-white/70">
      <FiServer size={12} className="text-[#FFCA40]" />
      {short}
      <span className="ml-0.5 rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/90">
        {count}
      </span>
    </span>
  );
}

function CooldownBar({ remaining }: { remaining: number }) {
  if (remaining <= 0) return null;
  return (
    <div className="mt-2 flex items-center gap-2">
      <FiClock size={14} className="shrink-0 text-red-400" />
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-red-400 transition-[width] duration-1000 ease-[cubic-bezier(0.23,1,0.32,1)]"
          style={{ width: `${Math.min((remaining / 60) * 100, 100)}%` }}
        />
      </div>
      <span className="text-xs text-red-300">{Math.ceil(remaining)}s</span>
    </div>
  );
}

function SuccessRateRing({ rate, size = 32 }: { rate: number; size?: number }) {
  const r = (size - 6) / 2;
  const circ = 2 * Math.PI * r;
  const fill = Math.min(Math.max(rate, 0), 100);
  const color = fill >= 90 ? '#34d399' : fill >= 70 ? '#fbbf24' : '#f87171';
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="3"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeDasharray={`${(fill / 100) * circ} ${circ}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

function ActivityMiniChart({ snapshot }: { snapshot: KeySnapshot }) {
  const bars = [
    { label: 'Req/hr', value: snapshot.requests_last_hour, color: '#60a5fa' },
    { label: 'Err/hr', value: snapshot.errors_last_hour, color: '#f87171' },
    { label: 'Limits', value: snapshot.rate_limited_hits, color: '#fbbf24' },
  ];
  const maxVal = Math.max(...bars.map((b) => b.value), 1);
  const chartH = 28;

  return (
    <div className="mb-3 rounded-lg bg-white/5 px-3 py-2">
      <p className="mb-1.5 text-[10px] uppercase tracking-wider text-white/30">
        Activity
      </p>
      <div className="flex items-end gap-2">
        {bars.map((bar) => {
          const barH = Math.max((bar.value / maxVal) * chartH, 2);
          return (
            <div key={bar.label} className="flex flex-1 flex-col items-center gap-1">
              <span
                className="text-[10px] font-mono tabular-nums"
                style={{ color: bar.color }}
              >
                {bar.value}
              </span>
              <div
                className="w-full rounded-sm transition-[height,background-color] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]"
                style={{
                  height: `${barH}px`,
                  backgroundColor: bar.color,
                  opacity: 0.7,
                }}
              />
              <span className="text-[9px] text-white/30">{bar.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const KeyCard = memo(function KeyCard({ snapshot }: { snapshot: KeySnapshot }) {
  const health = keyHealth(snapshot);
  const successRate =
    snapshot.total_requests > 0
      ? ((snapshot.successful_requests / snapshot.total_requests) * 100).toFixed(1)
      : 'N/A';

  const modelEntries = useMemo(
    () => Object.entries(snapshot.requests_by_model).sort((a, b) => b[1] - a[1]),
    [snapshot.requests_by_model],
  );

  return (
    <div
      className={clsx(
        'rounded-xl border p-5 backdrop-blur transition-[border-color,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]',
        healthColors[health],
      )}
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={clsx('h-2.5 w-2.5 rounded-full', healthDot[health])} />
          <h3 className="text-sm font-semibold text-white">{snapshot.key_label}</h3>
        </div>
        {snapshot.is_on_cooldown && (
          <span className="rounded-md bg-red-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-300">
            Cooldown
          </span>
        )}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-white/40">Total</p>
          <p className="font-mono text-lg font-bold text-white">
            {snapshot.total_requests.toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-white/40">Success</p>
          <div className="flex items-center gap-2">
            {successRate !== 'N/A' && (
              <SuccessRateRing rate={parseFloat(successRate)} />
            )}
            <p className="font-mono text-lg font-bold text-emerald-400">
              {successRate}%
            </p>
          </div>
        </div>
        <div>
          <p className="text-white/40">Last Hour</p>
          <p className="font-mono text-white">{snapshot.requests_last_hour}</p>
        </div>
        <div>
          <p className="text-white/40">Rate Limits</p>
          <p
            className={clsx(
              'font-mono',
              snapshot.rate_limited_hits > 0 ? 'text-red-400' : 'text-white/60',
            )}
          >
            {snapshot.rate_limited_hits}
          </p>
        </div>
      </div>

      <ActivityMiniChart snapshot={snapshot} />

      {modelEntries.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {modelEntries.map(([model, count]) => (
            <ModelBadge key={model} model={model} count={count} />
          ))}
        </div>
      )}

      <CooldownBar remaining={snapshot.cooldown_remaining_s} />

      <div className="mt-3 flex items-center justify-between text-[11px] text-white/30">
        <span>Used {timeAgo(snapshot.last_used_at)}</span>
        {snapshot.last_error_at && (
          <span className="text-red-400/60">
            Error {timeAgo(snapshot.last_error_at)}
          </span>
        )}
      </div>

      {snapshot.last_error_message && (
        <p className="mt-2 line-clamp-2 rounded-lg bg-red-500/10 px-3 py-2 text-[11px] text-red-200/70">
          {snapshot.last_error_message}
        </p>
      )}
    </div>
  );
});
