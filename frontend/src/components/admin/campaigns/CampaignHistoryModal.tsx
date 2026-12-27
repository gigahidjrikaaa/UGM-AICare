'use client';

import { useState, useCallback } from 'react';
import { History, Download } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { AccessibleDialog } from '@/components/ui/AccessibleDialog';
import { FOCUS_RING } from '@/components/ui/a11y';
import { getCampaignHistory } from '@/services/adminCampaignApi';
import { CampaignHistoryTable } from './CampaignHistoryTable';
import type { Campaign } from '@/types/admin/campaigns';

interface CampaignHistoryModalProps {
  campaign: Campaign;
  isOpen: boolean;
  onClose: () => void;
}

export function CampaignHistoryModal({ campaign, isOpen, onClose }: CampaignHistoryModalProps) {
  const [page, setPage] = useState(0);
  const pageSize = 20;

  const { data, isLoading } = useQuery({
    queryKey: ['campaign-history', campaign.id, page],
    queryFn: () => getCampaignHistory(campaign.id, page * pageSize, pageSize),
    enabled: isOpen,
  });

  const handleExportCSV = useCallback(() => {
    if (!data?.items) return;

    const headers = [
      'Execution Time',
      'Total Targeted',
      'Messages Sent',
      'Messages Failed',
      'Duration (s)',
      'Dry Run',
      'Executor ID',
    ];

    const rows = data.items.map((exec) => [
      new Date(exec.executed_at).toISOString(),
      exec.total_targeted,
      exec.messages_sent,
      exec.messages_failed,
      exec.execution_time_seconds.toFixed(2),
      exec.dry_run ? 'Yes' : 'No',
      exec.executed_by || 'N/A',
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `campaign-${campaign.id}-history.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [data, campaign.id]);

  return (
    <AccessibleDialog
      open={isOpen}
      onClose={onClose}
      title="Campaign History"
      description={campaign.name}
      size="5xl"
      closeLabel="Close campaign history modal"
      panelClassName="bg-linear-to-br from-[#00153a] via-[#001a47] to-[#00153a]"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-sm text-white/75">
            <History className="h-4 w-4 text-[#FFCA40]" aria-hidden="true" />
            <span>Execution logs for {campaign.name}</span>
          </div>
          {data && data.items.length > 0 && (
            <button
              type="button"
              onClick={handleExportCSV}
              className={`px-4 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded-lg transition-colors flex items-center gap-2 ${FOCUS_RING}`}
              title="Export to CSV"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Export CSV
            </button>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 shadow-lg overflow-hidden">
          <CampaignHistoryTable executions={data?.items || []} loading={isLoading} />
        </div>

        {data && data.total > pageSize && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1">
            <div className="text-sm text-white/65">
              Showing {page * pageSize + 1}-
              {Math.min((page + 1) * pageSize, data.total)} of {data.total} executions
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
                className={`px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage(page + 1)}
                disabled={(page + 1) * pageSize >= data.total}
                className={`px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </AccessibleDialog>
  );
}
