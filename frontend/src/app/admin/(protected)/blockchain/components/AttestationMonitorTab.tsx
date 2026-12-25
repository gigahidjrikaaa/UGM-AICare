'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAttestationMonitor } from '@/services/adminAttestationApi';
import type { AttestationMonitorResponse } from '@/types/admin/attestationMonitor';
import { AdminButton, AdminErrorBanner } from '@/components/ui/admin/kit';
import { formatDateTime, formatSeconds } from '../utils';
import { MetricCard } from './SharedPrimitives';
import {
  ActionsTable,
  ContractTelemetryRow,
  RecordsTable,
} from './AttestationTables';

export function AttestationMonitorTab() {
  const [data, setData] = useState<AttestationMonitorResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getAttestationMonitor(20);
      setData(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load attestation monitor',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const queueHealthText = useMemo(() => {
    if (!data) return '-';
    const { publish_queue: queue } = data;
    if (queue.total === 0) return 'No queued publish actions yet';
    return `${queue.confirmed} confirmed · ${queue.failed + queue.dead_letter} failed/dead-letter · ${queue.queued + queue.running + queue.approved} in progress`;
  }, [data]);

  const consistencySummary = useMemo(() => {
    const counters = data?.contracts ?? [];
    const withCounters = counters.filter(
      (item) =>
        item.onchain_publisher_published !== null &&
        !item.last_onchain_read_error,
    );
    const mismatched = withCounters.filter(
      (item) => item.publish_successes !== item.onchain_publisher_published,
    ).length;
    const readErrors = counters.filter((item) =>
      Boolean(item.last_onchain_read_error),
    ).length;

    if (counters.length === 0) {
      return 'No contract telemetry available yet.';
    }

    return `${mismatched} mismatch(es), ${withCounters.length - mismatched} aligned network(s), ${readErrors} RPC read error network(s).`;
  }, [data]);

  const explorerMap = useMemo(() => {
    const map: Record<number, string> = {};
    for (const contract of data?.contracts ?? []) {
      if (contract.chain_id && contract.explorer_base_url) {
        map[contract.chain_id] = contract.explorer_base_url;
      }
    }
    return map;
  }, [data]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-linear-to-r from-white/10 via-[#00153A] to-transparent p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-white">
              Attestation Monitor
            </h2>
            <p className="text-sm text-white/70">
              Operational view for counselor attestations from queue creation to on-chain publication.
            </p>
            <p className="mt-1 text-xs text-white/50">
              Last update: {formatDateTime(data?.generated_at ?? null)}
            </p>
          </div>
          <AdminButton variant="primary" onClick={load} disabled={loading}>
            {loading ? 'Loading...' : 'Refresh'}
          </AdminButton>
        </div>
      </div>

      <section className="rounded-xl border border-white/10 bg-[#00153A] p-4">
        <h3 className="text-lg font-medium text-white">
          What this attestation means
        </h3>
        <div className="mt-2 space-y-2 text-sm text-white/70">
          <p>
            An attestation is a counselor-issued proof that a specific intervention or quest milestone happened. The system stores hashed payload evidence on-chain, while sensitive counseling context stays off-chain.
          </p>
          <p>
            Flow: counselor action creates attestation record → autopilot queues publish action → worker submits tx to BSC attestation registry → record is confirmed with tx hash and chain metadata.
          </p>
          <p>
            The contract telemetry table compares backend-pipeline counters with direct on-chain counters to reveal drifts, stale workers, or RPC read failures.
          </p>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Attestations"
          value={String(data?.counts.total ?? 0)}
          hint="All records in attestation ledger"
        />
        <MetricCard
          label="Confirmed"
          value={String(data?.counts.confirmed ?? 0)}
          hint={`${data?.success_rate_percent ?? 0}% success rate`}
        />
        <MetricCard
          label="Pending + Queued"
          value={String(
            (data?.counts.pending ?? 0) + (data?.counts.queued ?? 0),
          )}
          hint="Not published yet"
        />
        <MetricCard
          label="Average Confirmation"
          value={formatSeconds(data?.avg_confirmation_seconds ?? null)}
          hint="Created to processed time"
        />
      </section>

      <section className="rounded-xl border border-white/10 bg-[#00153A] p-4">
        <h3 className="text-lg font-medium text-white">Publish Queue Health</h3>
        <p className="mt-1 text-sm text-white/60">{queueHealthText}</p>
        <div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <MetricCard
            label="Queued"
            value={String(data?.publish_queue.queued ?? 0)}
          />
          <MetricCard
            label="Approved"
            value={String(data?.publish_queue.approved ?? 0)}
          />
          <MetricCard
            label="Running"
            value={String(data?.publish_queue.running ?? 0)}
          />
          <MetricCard
            label="Confirmed"
            value={String(data?.publish_queue.confirmed ?? 0)}
          />
          <MetricCard
            label="Failed"
            value={String(data?.publish_queue.failed ?? 0)}
          />
          <MetricCard
            label="Dead Letter"
            value={String(data?.publish_queue.dead_letter ?? 0)}
          />
        </div>
      </section>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-xl font-semibold text-white">
            Telemetry &amp; Logs
          </h3>
          <p className="text-sm text-white/60">
            Lifecycle logs and registry-level counters.
          </p>
        </div>
      </div>

      {error ? <AdminErrorBanner message={error} onRetry={load} /> : null}

      <section className="rounded-xl border border-white/10 bg-[#00153A] p-4">
        <h3 className="text-lg font-medium text-white">
          Contract Publisher Telemetry (Backend vs On-chain)
        </h3>
        <p className="mt-1 text-sm text-white/60">{consistencySummary}</p>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm text-white/90">
            <thead>
              <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-white/50">
                <th className="px-3 py-2">Network</th>
                <th className="px-3 py-2">Contract</th>
                <th className="px-3 py-2">Publisher</th>
                <th className="px-3 py-2">State</th>
                <th className="px-3 py-2">Backend Success / Attempts</th>
                <th className="px-3 py-2">Backend Failures</th>
                <th className="px-3 py-2">On-chain Publisher Count</th>
                <th className="px-3 py-2">On-chain Total</th>
                <th className="px-3 py-2">Last Backend Success</th>
                <th className="px-3 py-2">Last On-chain Publish</th>
                <th className="px-3 py-2">Consistency</th>
                <th className="px-3 py-2">Pipeline Error</th>
                <th className="px-3 py-2">On-chain Read Error</th>
              </tr>
            </thead>
            <tbody>
              {(data?.contracts ?? []).map((item) => (
                <ContractTelemetryRow
                  key={`${item.chain_id}-${item.short_name}`}
                  item={item}
                />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-white/10 bg-[#00153A] p-4">
        <h3 className="text-lg font-medium text-white">
          Recent Attestation Records
        </h3>
        <div className="mt-3">
          <RecordsTable
            records={data?.recent_records ?? []}
            explorerMap={explorerMap}
          />
        </div>
      </section>

      <section className="rounded-xl border border-white/10 bg-[#00153A] p-4">
        <h3 className="text-lg font-medium text-white">
          Recent Publish Actions
        </h3>
        <div className="mt-3">
          <ActionsTable
            actions={data?.recent_publish_actions ?? []}
            explorerMap={explorerMap}
          />
        </div>
      </section>
    </div>
  );
}
