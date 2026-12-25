'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAdminContractsStatus } from '@/services/adminContractsApi';
import type {
  AdminContractStatusItem,
  AdminContractsStatusResponse,
} from '@/types/admin/contracts';
import { AdminButton, AdminErrorBanner } from '@/components/ui/admin/kit';
import { MetricCard } from './SharedPrimitives';
import { ContractsTable } from './ContractsTable';
import { ContractErrorModal } from './ContractErrorModal';

export function ContractHealthTab() {
  const [data, setData] = useState<AdminContractsStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorModalItem, setErrorModalItem] =
    useState<AdminContractStatusItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getAdminContractsStatus();
      setData(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load smart contract status',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const grouped = useMemo(() => {
    const items = data?.contracts ?? [];
    return {
      token: items.filter((item) => item.category === 'token'),
      badge: items.filter((item) => item.category === 'badge'),
      attestation: items.filter((item) => item.category === 'attestation'),
    };
  }, [data]);

  const totalContracts = data?.contracts.length ?? 0;
  const readyContracts = useMemo(
    () => (data?.contracts ?? []).filter((item) => item.is_ready).length,
    [data],
  );
  const degradedContracts = useMemo(
    () =>
      (data?.contracts ?? []).filter(
        (item) => item.is_configured && !item.is_ready,
      ).length,
    [data],
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-linear-to-r from-[#FFCA40]/15 via-[#00153A] to-transparent p-5 shadow-lg shadow-black/20">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-white">Smart Contracts</h2>
            <p className="text-sm text-white/70">
              Monitor contract readiness, RPC health, and publisher wallet state across supported chains.
            </p>
            <p className="mt-1 text-xs text-white/50">
              Overall status:{' '}
              <span className="font-medium text-white">
                {data?.status ?? '-'}
              </span>
            </p>
          </div>
          <AdminButton variant="primary" onClick={load} disabled={loading}>
            {loading ? 'Loading...' : 'Refresh'}
          </AdminButton>
        </div>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard
          label="Tracked Contracts"
          value={String(totalContracts)}
          hint="Token, badge, and attestation registries"
        />
        <MetricCard
          label="Ready"
          value={String(readyContracts)}
          hint="Fully configured and connected"
        />
        <MetricCard
          label="Degraded"
          value={String(degradedContracts)}
          hint="Configured but not currently ready"
        />
      </section>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-lg font-medium text-white">
            Registry Status Tables
          </h3>
          <p className="text-sm text-white/60">
            Click contract addresses to open explorer pages when available.
          </p>
        </div>
      </div>

      {error && <AdminErrorBanner message={error} onRetry={load} />}

      <section className="rounded-xl border border-white/10 bg-[#00153A] p-4 shadow-lg shadow-black/15">
        <h3 className="text-lg font-medium text-white">
          Attestation Registries
        </h3>
        <ContractsTable
          items={grouped.attestation}
          loading={loading}
          onOpenError={setErrorModalItem}
        />
      </section>

      <section className="rounded-xl border border-white/10 bg-[#00153A] p-4 shadow-lg shadow-black/15">
        <h3 className="text-lg font-medium text-white">Badge Registries</h3>
        <ContractsTable
          items={grouped.badge}
          loading={loading}
          onOpenError={setErrorModalItem}
        />
      </section>

      <section className="rounded-xl border border-white/10 bg-[#00153A] p-4 shadow-lg shadow-black/15">
        <h3 className="text-lg font-medium text-white">Token Contracts</h3>
        <ContractsTable
          items={grouped.token}
          loading={loading}
          onOpenError={setErrorModalItem}
        />
      </section>

      <ContractErrorModal
        item={errorModalItem}
        onClose={() => setErrorModalItem(null)}
      />
    </div>
  );
}
