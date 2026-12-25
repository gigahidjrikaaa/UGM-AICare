import type { AttestationContractTelemetry } from '@/types/admin/attestationMonitor';

export function shortAddress(value: string | null): string {
  if (!value) return '-';
  if (value.length < 14) return value;
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

export function shortHash(value: string | null, left = 8, right = 6): string {
  if (!value) return '-';
  if (value.length <= left + right + 3) return value;
  return `${value.slice(0, left)}...${value.slice(-right)}`;
}

export function formatDateTime(value: string | null): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export function formatSeconds(value: number | null): string {
  if (value === null || Number.isNaN(value)) return '-';
  if (value < 60) return `${value.toFixed(1)}s`;
  return `${(value / 60).toFixed(1)}m`;
}

export function statusText(status: string): string {
  return status.replaceAll('_', ' ').toUpperCase();
}

export function txExplorerUrl(
  chainId: number | null,
  txHash: string | null,
  explorerMap: Record<number, string>,
): string | null {
  if (!chainId || !txHash) return null;
  const base = explorerMap[chainId];
  if (!base) return null;
  return `${base}/tx/${txHash}`;
}

export function statusBadge(ready: boolean, configured: boolean): string {
  if (!configured) return 'NOT CONFIGURED';
  if (ready) return 'READY';
  return 'DEGRADED';
}

export function statusClass(ready: boolean, configured: boolean): string {
  if (!configured) return 'text-amber-200 border-amber-200/30 bg-amber-500/10';
  if (ready) return 'text-emerald-200 border-emerald-200/30 bg-emerald-500/10';
  return 'text-red-200 border-red-200/30 bg-red-500/10';
}

export function getCounterConsistency(item: AttestationContractTelemetry): {
  label: string;
  className: string;
  detail: string;
} {
  if (item.last_onchain_read_error) {
    return {
      label: 'ON-CHAIN READ ERROR',
      className: 'border-red-400/40 bg-red-500/10 text-red-200',
      detail: 'Cannot compare counters until RPC reads recover.',
    };
  }

  if (item.onchain_publisher_published === null) {
    return {
      label: 'UNKNOWN',
      className: 'border-white/20 bg-[#00153A] text-white/70',
      detail: 'On-chain publisher counter not available.',
    };
  }

  const delta = item.publish_successes - item.onchain_publisher_published;
  if (delta === 0) {
    return {
      label: 'ALIGNED',
      className: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200',
      detail: 'Backend success count matches on-chain publisher count.',
    };
  }

  return {
    label: delta > 0 ? 'BACKEND AHEAD' : 'ON-CHAIN AHEAD',
    className: 'border-amber-400/40 bg-amber-500/10 text-amber-200',
    detail: `Counter delta: ${Math.abs(delta)}.`,
  };
}
