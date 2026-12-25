'use client';

import { memo } from 'react';
import type {
  AttestationContractTelemetry,
  AttestationRecordItem,
  PublishActionItem,
} from '@/types/admin/attestationMonitor';
import {
  formatDateTime,
  getCounterConsistency,
  shortHash,
  statusText,
  txExplorerUrl,
} from '../utils';
import { NetworkBadge } from './SharedPrimitives';

export const ContractTelemetryRow = memo(function ContractTelemetryRow({
  item,
}: {
  item: AttestationContractTelemetry;
}) {
  const readiness = item.is_ready
    ? 'READY'
    : item.rpc_connected
      ? 'DEGRADED'
      : 'OFFLINE';
  const consistency = getCounterConsistency(item);

  return (
    <tr className="border-b border-white/5 align-top transition-colors hover:bg-white/10">
      <td className="px-3 py-2">
        <NetworkBadge name={item.network} logoUrl={item.network_logo_url} />
        <div className="text-xs text-white/50">Chain {item.chain_id}</div>
      </td>
      <td className="px-3 py-2">
        {item.contract_address && item.explorer_base_url ? (
          <a
            href={`${item.explorer_base_url}/address/${item.contract_address}`}
            target="_blank"
            rel="noreferrer"
            className="text-[#FFCA40] hover:underline"
          >
            {shortHash(item.contract_address, 10, 6)}
          </a>
        ) : (
          shortHash(item.contract_address)
        )}
      </td>
      <td className="px-3 py-2">{shortHash(item.publisher_address)}</td>
      <td className="px-3 py-2">{readiness}</td>
      <td className="px-3 py-2">
        {item.publish_successes} / {item.publish_attempts}
      </td>
      <td className="px-3 py-2">{item.publish_failures}</td>
      <td className="px-3 py-2">{item.onchain_publisher_published ?? '-'}</td>
      <td className="px-3 py-2">{item.onchain_total_published ?? '-'}</td>
      <td className="px-3 py-2">{formatDateTime(item.last_publish_success_at)}</td>
      <td className="px-3 py-2">{formatDateTime(item.onchain_last_published_at)}</td>
      <td className="px-3 py-2">
        <span
          className={`inline-flex rounded-md border px-2 py-1 text-xs ${consistency.className}`}
        >
          {consistency.label}
        </span>
        <div className="mt-1 text-xs text-white/60">{consistency.detail}</div>
      </td>
      <td
        className="max-w-52 truncate px-3 py-2 text-xs text-white/60"
        title={item.last_error ?? ''}
      >
        {item.last_error ?? '-'}
      </td>
      <td
        className="max-w-52 truncate px-3 py-2 text-xs text-white/60"
        title={item.last_onchain_read_error ?? ''}
      >
        {item.last_onchain_read_error ?? '-'}
      </td>
    </tr>
  );
});

const RecordRow = memo(function RecordRow({
  record,
  explorerMap,
}: {
  record: AttestationRecordItem;
  explorerMap: Record<number, string>;
}) {
  const explorerUrl = txExplorerUrl(record.chain_id, record.tx_hash, explorerMap);
  return (
    <tr className="border-b border-white/5 align-top transition-colors hover:bg-white/10">
      <td className="px-3 py-2">
        <div>#{record.id}</div>
        <div className="text-xs text-white/50">
          Attestation {shortHash(record.attestation_id)}
        </div>
      </td>
      <td className="px-3 py-2">{statusText(record.status)}</td>
      <td className="px-3 py-2">{record.counselor_id}</td>
      <td className="px-3 py-2">{formatDateTime(record.created_at)}</td>
      <td className="px-3 py-2">{formatDateTime(record.processed_at)}</td>
      <td className="px-3 py-2">
        <div>{shortHash(record.tx_hash)}</div>
        {explorerUrl ? (
          <a
            href={explorerUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center rounded-md border border-[#FFCA40]/40 bg-[#FFCA40]/10 px-2 py-1 text-xs text-[#FFCA40] hover:bg-[#FFCA40]/15"
          >
            Open Explorer
          </a>
        ) : null}
      </td>
      <td
        className="max-w-52 truncate px-3 py-2 text-xs text-white/60"
        title={record.last_error ?? ''}
      >
        {record.last_error ?? '-'}
      </td>
    </tr>
  );
});

export function RecordsTable({
  records,
  explorerMap,
}: {
  records: AttestationRecordItem[];
  explorerMap: Record<number, string>;
}) {
  if (records.length === 0) {
    return (
      <p className="text-sm text-white/60">No attestation records available.</p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm text-white/90">
        <thead>
          <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-white/50">
            <th className="px-3 py-2">Record</th>
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2">Counselor</th>
            <th className="px-3 py-2">Created</th>
            <th className="px-3 py-2">Processed</th>
            <th className="px-3 py-2">Tx Hash</th>
            <th className="px-3 py-2">Error</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <RecordRow key={record.id} record={record} explorerMap={explorerMap} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

const ActionRow = memo(function ActionRow({
  action,
  explorerMap,
}: {
  action: PublishActionItem;
  explorerMap: Record<number, string>;
}) {
  const explorerUrl = txExplorerUrl(action.chain_id, action.tx_hash, explorerMap);
  return (
    <tr className="border-b border-white/5 align-top transition-colors hover:bg-white/10">
      <td className="px-3 py-2">
        <div>#{action.id}</div>
        <div className="text-xs text-white/50">
          Record {action.attestation_record_id ?? '-'}
        </div>
      </td>
      <td className="px-3 py-2">{statusText(action.status)}</td>
      <td className="px-3 py-2">{action.retry_count}</td>
      <td className="px-3 py-2">{formatDateTime(action.created_at)}</td>
      <td className="px-3 py-2">{formatDateTime(action.executed_at)}</td>
      <td className="px-3 py-2">
        <div>{shortHash(action.tx_hash)}</div>
        {explorerUrl ? (
          <a
            href={explorerUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center rounded-md border border-[#FFCA40]/40 bg-[#FFCA40]/10 px-2 py-1 text-xs text-[#FFCA40] hover:bg-[#FFCA40]/15"
          >
            Open Explorer
          </a>
        ) : null}
      </td>
      <td
        className="max-w-52 truncate px-3 py-2 text-xs text-white/60"
        title={action.error_message ?? ''}
      >
        {action.error_message ?? '-'}
      </td>
    </tr>
  );
});

export function ActionsTable({
  actions,
  explorerMap,
}: {
  actions: PublishActionItem[];
  explorerMap: Record<number, string>;
}) {
  if (actions.length === 0) {
    return (
      <p className="text-sm text-white/60">No publish actions available.</p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm text-white/90">
        <thead>
          <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-white/50">
            <th className="px-3 py-2">Action</th>
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2">Retries</th>
            <th className="px-3 py-2">Created</th>
            <th className="px-3 py-2">Executed</th>
            <th className="px-3 py-2">Tx Hash</th>
            <th className="px-3 py-2">Error</th>
          </tr>
        </thead>
        <tbody>
          {actions.map((action) => (
            <ActionRow key={action.id} action={action} explorerMap={explorerMap} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
