'use client';

import type { AdminContractStatusItem } from '@/types/admin/contracts';
import { AdminButton } from '@/components/ui/admin/kit';
import { statusBadge } from '../utils';

export function ContractErrorModal({
  item,
  onClose,
}: {
  item: AdminContractStatusItem | null;
  onClose: () => void;
}) {
  if (!item) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-white/15 bg-[#000c24] p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-white">
              Contract Error Detail
            </h3>
            <p className="mt-1 text-xs text-white/60">
              {item.name} · {item.network}
            </p>
          </div>
          <AdminButton onClick={onClose}>Close</AdminButton>
        </div>

        <div className="grid grid-cols-1 gap-3 text-xs text-white/70 md:grid-cols-2">
          <div className="rounded-lg border border-white/10 bg-[#00153A] p-3">
            <p className="text-white/50">Contract Address</p>
            <p className="mt-1 break-all text-white">
              {item.contract_address ?? '-'}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#00153A] p-3">
            <p className="text-white/50">Publisher Address</p>
            <p className="mt-1 break-all text-white">
              {item.publisher_address ?? '-'}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#00153A] p-3">
            <p className="text-white/50">RPC Connectivity</p>
            <p className="mt-1 text-white">
              {item.rpc_connected ? 'Connected' : 'Disconnected'}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#00153A] p-3">
            <p className="text-white/50">Readiness</p>
            <p className="mt-1 text-white">
              {statusBadge(item.is_ready, item.is_configured)}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-red-400/30 bg-red-500/10 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-red-200/80">
            Error Message
          </p>
          <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap wrap-break-word text-sm text-red-100">
            {item.last_error ?? 'No error details available.'}
          </pre>
        </div>

        {Object.keys(item.details ?? {}).length > 0 ? (
          <div className="mt-4 rounded-lg border border-white/10 bg-[#00153A] p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-white/60">
              Additional Details
            </p>
            <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap wrap-break-word text-xs text-white/75">
              {JSON.stringify(item.details, null, 2)}
            </pre>
          </div>
        ) : null}
      </div>
    </div>
  );
}
