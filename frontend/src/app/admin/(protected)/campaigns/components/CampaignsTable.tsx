'use client';

import { memo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowPathIcon,
  ChartBarIcon,
  ClockIcon,
  InboxIcon,
  PlayIcon,
  RocketLaunchIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { StatusChip } from '@/components/ui/admin/kit';
import { formatTargetAudience } from '@/lib/campaignUtils';
import type {
  Campaign,
  CampaignFilters,
  CampaignPriority,
} from '@/types/admin/campaigns';
import { CAMPAIGN_STATUS_LABELS } from '@/types/admin/campaigns';

function PriorityIndicator({ priority }: { priority?: CampaignPriority }) {
  switch (priority) {
    case 'high':
      return (
        <div className="h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
      );
    case 'medium':
      return (
        <div className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
      );
    case 'low':
      return (
        <div className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
      );
    default:
      return <div className="h-2 w-2 rounded-full bg-slate-400" />;
  }
}

const CampaignRow = memo(function CampaignRow({
  campaign,
  onEdit,
  onExecute,
  onHistory,
  onMetrics,
  onDelete,
}: {
  campaign: Campaign;
  onEdit: (campaign: Campaign) => void;
  onExecute: (campaign: Campaign) => void;
  onHistory: (campaign: Campaign) => void;
  onMetrics: (campaign: Campaign) => void;
  onDelete: (campaignId: string) => void;
}) {
  return (
    <motion.tr
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="group cursor-pointer transition-colors hover:bg-white/4"
      onClick={() => onEdit(campaign)}
    >
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/5 bg-linear-to-br from-indigo-500/20 to-purple-500/20 transition-colors group-hover:border-white/20">
            <RocketLaunchIcon className="h-5 w-5 text-indigo-300" />
          </div>
          <div>
            <div className="font-semibold text-white transition-colors group-hover:text-[#FFCA40]">
              {campaign.name}
            </div>
            {campaign.description && (
              <div className="mt-0.5 max-w-60 truncate text-xs text-white/40">
                {campaign.description}
              </div>
            )}
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <StatusChip
          status={campaign.status}
          label={CAMPAIGN_STATUS_LABELS[campaign.status]}
        />
      </td>
      <td className="px-6 py-4 text-white/70">
        {formatTargetAudience(campaign.target_audience as unknown)}
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-2">
          <PriorityIndicator priority={campaign.priority} />
          <span className="capitalize text-white/80">
            {campaign.priority || 'medium'}
          </span>
        </div>
      </td>
      <td className="px-6 py-4 text-white/50">
        {campaign.last_executed_at
          ? new Date(campaign.last_executed_at).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })
          : 'Never run'}
      </td>
      <td className="px-6 py-4">
        <div
          className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100"
          onClick={(e) => e.stopPropagation()}
        >
          {campaign.status === 'active' && (
            <button
              type="button"
              onClick={() => onExecute(campaign)}
              className="tooltip-trigger rounded-lg p-2 text-emerald-400 transition-colors hover:bg-emerald-400/10"
              title="Execute Now"
            >
              <PlayIcon className="h-5 w-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onHistory(campaign)}
            className="rounded-lg p-2 text-purple-400 transition-colors hover:bg-purple-400/10"
            title="Execution History"
          >
            <ClockIcon className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => onMetrics(campaign)}
            className="rounded-lg p-2 text-blue-400 transition-colors hover:bg-blue-400/10"
            title="View Metrics"
          >
            <ChartBarIcon className="h-5 w-5" />
          </button>
          <div className="mx-1 h-4 w-px bg-white/10" />
          <button
            type="button"
            onClick={() => onDelete(campaign.id)}
            className="rounded-lg p-2 text-rose-400 transition-colors hover:bg-rose-400/10"
            title="Delete"
          >
            <TrashIcon className="h-5 w-5" />
          </button>
        </div>
      </td>
    </motion.tr>
  );
});

interface CampaignsTableProps {
  items?: Campaign[];
  total?: number;
  isLoading: boolean;
  isRefetching: boolean;
  filters: CampaignFilters;
  onCreateCampaign: () => void;
  onEditCampaign: (campaign: Campaign) => void;
  onExecuteCampaign: (campaign: Campaign) => void;
  onViewHistory: (campaign: Campaign) => void;
  onViewMetrics: (campaign: Campaign) => void;
  onDeleteCampaign: (campaignId: string) => void;
  onPageChange: (page: number) => void;
}

export function CampaignsTable({
  items,
  total = 0,
  isLoading,
  isRefetching,
  filters,
  onCreateCampaign,
  onEditCampaign,
  onExecuteCampaign,
  onViewHistory,
  onViewMetrics,
  onDeleteCampaign,
  onPageChange,
}: CampaignsTableProps) {
  const page = filters.page || 1;
  const pageSize = filters.page_size || 20;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-2xl backdrop-blur-xl">
      {isLoading ? (
        <div className="flex h-64 flex-col items-center justify-center space-y-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/10 border-t-[#FFCA40]" />
          <p className="text-sm text-white/50">Fetching campaigns...</p>
        </div>
      ) : !items?.length ? (
        <div className="flex h-64 flex-col items-center justify-center space-y-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5">
            <InboxIcon className="h-8 w-8 text-white/40" />
          </div>
          <div>
            <p className="text-lg font-medium text-white">No campaigns found</p>
            <p className="text-sm text-white/40">
              Get started by creating your first proactive outreach.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateCampaign}
            className="mt-2 rounded-lg bg-white/10 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/20"
          >
            Create Campaign
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="border-b border-white/10 bg-white/2 text-xs uppercase tracking-wider text-white/40">
              <tr>
                <th className="px-6 py-4 font-medium">Campaign Name</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Target Audience</th>
                <th className="px-6 py-4 font-medium">Priority</th>
                <th className="px-6 py-4 font-medium">Last Executed</th>
                <th className="px-6 py-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              <AnimatePresence>
                {items.map((campaign) => (
                  <CampaignRow
                    key={campaign.id}
                    campaign={campaign}
                    onEdit={onEditCampaign}
                    onExecute={onExecuteCampaign}
                    onHistory={onViewHistory}
                    onMetrics={onViewMetrics}
                    onDelete={onDeleteCampaign}
                  />
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}

      {total > pageSize && (
        <div className="flex items-center justify-between border-t border-white/10 bg-white/2 px-6 py-4">
          <div className="text-sm text-white/50">
            Showing{' '}
            <span className="font-medium text-white">
              {(page - 1) * pageSize + 1}
            </span>{' '}
            to{' '}
            <span className="font-medium text-white">
              {Math.min(page * pageSize, total)}
            </span>{' '}
            of <span className="font-medium text-white">{total}</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onPageChange(page - 1)}
              disabled={page === 1}
              className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-white/5"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => onPageChange(page + 1)}
              disabled={page * pageSize >= total}
              className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-white/5"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {isRefetching && !isLoading && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-start justify-center bg-[#00153a]/20 pt-8 backdrop-blur-[1px]">
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-[#00153a] px-4 py-2 shadow-2xl">
            <ArrowPathIcon className="h-4 w-4 animate-spin text-[#FFCA40]" />
            <span className="text-xs font-medium text-white/80">Updating...</span>
          </div>
        </div>
      )}
    </div>
  );
}
