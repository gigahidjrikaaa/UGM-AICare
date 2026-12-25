'use client';

import { useMemo } from 'react';
import { FiAlertTriangle } from 'react-icons/fi';
import clsx from 'clsx';
import type { ApiKeyStatusResponse } from '@/types/admin/apiKeys';

export function AlertBanner({ data }: { data: ApiKeyStatusResponse }) {
  const alerts = useMemo(() => {
    const { summary, keys } = data;
    const list: { level: 'critical' | 'warning'; message: string }[] = [];
    const breakerSummary = data.circuit_breakers?.summary;

    if (summary.keys_on_cooldown >= summary.total_keys && summary.total_keys > 0) {
      list.push({
        level: 'critical',
        message:
          'All API keys are on cooldown. Requests will fail until cooldown expires.',
      });
    } else if (summary.keys_on_cooldown > 0) {
      list.push({
        level: 'warning',
        message: `${summary.keys_on_cooldown} of ${summary.total_keys} keys on cooldown. Rotation is handling it.`,
      });
    }

    if (summary.error_rate > 25 && summary.total_requests > 10) {
      list.push({
        level: 'critical',
        message: `Error rate is ${summary.error_rate}% across all keys.`,
      });
    } else if (summary.error_rate > 10 && summary.total_requests > 10) {
      list.push({
        level: 'warning',
        message: `Error rate elevated at ${summary.error_rate}%.`,
      });
    }

    keys.forEach((k) => {
      if (k.rate_limited_hits > 5 && k.errors_last_hour > 3) {
        list.push({
          level: 'warning',
          message: `${k.key_label} approaching quota: ${k.rate_limited_hits} rate limits, ${k.errors_last_hour} errors in the last hour.`,
        });
      }
    });

    if (breakerSummary?.open_models && breakerSummary.open_models > 0) {
      list.push({
        level: breakerSummary.open_models > 1 ? 'critical' : 'warning',
        message: `${breakerSummary.open_models} model circuit breaker(s) open. Requests will route around affected models.`,
      });
    }

    return list;
  }, [data]);

  if (alerts.length === 0) return null;

  return (
    <div className="space-y-2">
      {alerts.map((a, i) => (
        <div
          key={i}
          className={clsx(
            'flex items-start gap-3 rounded-xl border p-4 text-sm',
            a.level === 'critical'
              ? 'border-red-500/40 bg-red-500/10 text-red-100'
              : 'border-yellow-500/40 bg-yellow-500/10 text-yellow-100',
          )}
        >
          <FiAlertTriangle
            className={clsx(
              'mt-0.5 shrink-0',
              a.level === 'critical' ? 'text-red-400' : 'text-yellow-400',
            )}
            size={18}
          />
          {a.message}
        </div>
      ))}
    </div>
  );
}
