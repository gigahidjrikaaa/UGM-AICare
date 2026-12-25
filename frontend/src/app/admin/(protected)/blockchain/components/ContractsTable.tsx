'use client';

import { memo } from 'react';
import type { AdminContractStatusItem } from '@/types/admin/contracts';
import { shortAddress, statusBadge, statusClass } from '../utils';
import { HeaderWithTooltip, NetworkBadge } from './SharedPrimitives';

const ContractTableRow = memo(function ContractTableRow({
  item,
  onOpenError,
}: {
  item: AdminContractStatusItem;
  onOpenError: (item: AdminContractStatusItem) => void;
}) {
  return (
    <tr className="border-b border-white/5 align-top transition-colors hover:bg-white/10">
      <td className="px-3 py-2">
        <div className="font-medium text-white">{item.name}</div>
        <div className="text-xs text-white/50">{item.category}</div>
      </td>
      <td className="px-3 py-2">
        <NetworkBadge name={item.network} logoUrl={item.network_logo_url} />
        <div className="text-xs text-white/50">
          {item.chain_id ? `Chain ${item.chain_id}` : '-'}
        </div>
      </td>
      <td className="px-3 py-2">
        {item.contract_address ? (
          item.explorer_base_url ? (
            <a
              href={`${item.explorer_base_url}/address/${item.contract_address}`}
              target="_blank"
              rel="noreferrer"
              className="text-[#FFCA40] hover:underline"
            >
              {shortAddress(item.contract_address)}
            </a>
          ) : (
            shortAddress(item.contract_address)
          )
        ) : (
          '-'
        )}
      </td>
      <td className="px-3 py-2">{shortAddress(item.publisher_address)}</td>
      <td className="px-3 py-2">
        {item.rpc_connected ? 'Connected' : 'Disconnected'}
      </td>
      <td className="px-3 py-2">
        <span
          className={`rounded-md border px-2 py-1 text-xs ${statusClass(
            item.is_ready,
            item.is_configured,
          )}`}
        >
          {statusBadge(item.is_ready, item.is_configured)}
        </span>
      </td>
      <td
        className="max-w-65 truncate px-3 py-2 text-xs text-white/60"
        title={item.last_error ?? ''}
      >
        {item.last_error ? (
          <button
            type="button"
            onClick={() => onOpenError(item)}
            className="rounded-md border border-red-300/30 bg-red-500/10 px-2 py-1 text-xs text-red-200 hover:bg-red-500/20"
          >
            View Error
          </button>
        ) : (
          '-'
        )}
      </td>
    </tr>
  );
});

export function ContractsTable({
  items,
  loading,
  onOpenError,
}: {
  items: AdminContractStatusItem[];
  loading: boolean;
  onOpenError: (item: AdminContractStatusItem) => void;
}) {
  if (!loading && items.length === 0) {
    return (
      <p className="mt-3 text-sm text-white/60">
        No contracts found in this category.
      </p>
    );
  }

  return (
    <div className="mt-3 overflow-x-auto">
      <table className="min-w-full text-sm text-white/90">
        <thead>
          <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-white/50">
            <th className="px-3 py-2">
              <HeaderWithTooltip
                label="Contract"
                tooltip="Contract name and category tracked by admin monitoring."
              />
            </th>
            <th className="px-3 py-2">
              <HeaderWithTooltip
                label="Network"
                tooltip="Blockchain network where this contract is expected to run (with chain id)."
              />
            </th>
            <th className="px-3 py-2">
              <HeaderWithTooltip
                label="Address"
                tooltip="Deployed contract address. Click to open explorer address page when available."
              />
            </th>
            <th className="px-3 py-2">
              <HeaderWithTooltip
                label="Publisher"
                tooltip="Wallet used by backend for privileged contract actions (mint/publish)."
              />
            </th>
            <th className="px-3 py-2">
              <HeaderWithTooltip
                label="RPC"
                tooltip="Current connectivity status to the configured RPC endpoint."
              />
            </th>
            <th className="px-3 py-2">
              <HeaderWithTooltip
                label="Status"
                tooltip="Readiness derived from configuration presence plus live RPC/contract accessibility."
              />
            </th>
            <th className="px-3 py-2">
              <HeaderWithTooltip
                label="Error"
                tooltip="Latest backend error while checking or using this contract. Click to view full details."
              />
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <ContractTableRow
              key={item.key}
              item={item}
              onOpenError={onOpenError}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
