'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FiActivity,
  FiKey,
  FiRefreshCw,
  FiTrendingUp,
  FiXCircle,
} from 'react-icons/fi';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { apiCall } from '@/utils/adminApi';
import type {
  ActiveModelStatusResponse,
  ApiKeyStatusResponse,
} from '@/types/admin/apiKeys';
import {
  AdminButton,
  AdminErrorBanner,
  AdminPageHeader,
  PageSpinner,
} from '@/components/ui/admin/kit';
import { formatChatModelLabel, formatUptime } from './utils';
import { SummaryCard } from './components/SummaryCard';
import { KeyCard } from './components/KeyCard';
import { AlertBanner } from './components/AlertBanner';
import { CircuitBreakerPanel } from './components/CircuitBreakerPanel';
import {
  FallbackChainViz,
  ModelHistoryChart,
  ModelUsageChart,
} from './components/ModelCharts';
import { ActiveModelCard } from './components/ActiveModelCard';

export default function AdminApiKeysPage() {
  const [data, setData] = useState<ApiKeyStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeModelDraft, setActiveModelDraft] = useState('');
  const [updatingActiveModel, setUpdatingActiveModel] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const modelSelectionDirtyRef = useRef(false);

  const fetchStatus = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await apiCall<ApiKeyStatusResponse>(
        '/api/v1/admin/system/api-keys/status',
      );
      setData(res);
      if (!modelSelectionDirtyRef.current) {
        setActiveModelDraft(res.active_chat_model);
      }
      setError(null);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to load API key status';
      setError(msg);
      if (!silent) toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateActiveModel = useCallback(async () => {
    if (!activeModelDraft.trim()) {
      toast.error('Please choose a valid model.');
      return;
    }

    try {
      setUpdatingActiveModel(true);
      const response = await apiCall<ActiveModelStatusResponse>(
        '/api/v1/admin/system/api-keys/active-model',
        {
          method: 'PUT',
          body: JSON.stringify({ model: activeModelDraft.trim() }),
        },
      );

      setData((prev) =>
        prev
          ? {
              ...prev,
              active_chat_model: response.active_chat_model,
              active_chat_provider: response.active_chat_provider,
              supported_chat_models: response.supported_chat_models,
            }
          : prev,
      );
      modelSelectionDirtyRef.current = false;
      setActiveModelDraft(response.active_chat_model);
      toast.success(
        `Active AI set to ${formatChatModelLabel(response.active_chat_model)}.`,
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to update active AI model';
      toast.error(msg);
    } finally {
      setUpdatingActiveModel(false);
    }
  }, [activeModelDraft]);

  useEffect(() => {
    void fetchStatus();
    intervalRef.current = setInterval(() => void fetchStatus(true), 15_000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchStatus]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={<FiKey className="h-7 w-7" />}
        title="API Key Monitor"
        subtitle="Real-time API key usage, health, and quota tracking. Auto-refreshes every 15 seconds."
        actions={
          <AdminButton onClick={() => fetchStatus()} disabled={loading}>
            <FiRefreshCw size={14} className={clsx(loading && 'animate-spin')} />
            Refresh
          </AdminButton>
        }
      />

      {loading && !data && <PageSpinner label="Loading API key status..." />}

      {error && !loading && !data && (
        <AdminErrorBanner message={error} onRetry={() => fetchStatus()} />
      )}

      {data && (
        <>
          <AlertBanner data={data} />

          <ActiveModelCard
            data={data}
            activeModelDraft={activeModelDraft}
            updatingActiveModel={updatingActiveModel}
            onDraftChange={(value) => {
              modelSelectionDirtyRef.current = true;
              setActiveModelDraft(value);
            }}
            onApply={updateActiveModel}
          />

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <SummaryCard
              icon={<FiKey size={16} />}
              label="Total Keys"
              value={data.summary.total_keys}
              sub={`${data.summary.active_keys} active`}
              accent
            />
            <SummaryCard
              icon={<FiActivity size={16} />}
              label="Open Breakers"
              value={data.circuit_breakers.summary.open_models}
              sub={`${data.circuit_breakers.summary.total_models} tracked`}
            />
            <SummaryCard
              icon={<FiTrendingUp size={16} />}
              label="Total Requests"
              value={data.summary.total_requests.toLocaleString()}
              sub={`${data.summary.requests_last_hour} in last hour`}
            />
            <SummaryCard
              icon={<FiXCircle size={16} />}
              label="Errors"
              value={data.summary.total_errors}
              sub={`${data.summary.error_rate}% error rate`}
              progress={data.summary.error_rate}
            />
            <SummaryCard
              icon={<FiActivity size={16} />}
              label="Uptime"
              value={formatUptime(data.summary.uptime_seconds)}
              sub={`${data.summary.total_rate_limited} rate limits total`}
            />
          </div>

          <CircuitBreakerPanel payload={data.circuit_breakers} />

          <ModelUsageChart snapshots={data.keys} />

          <ModelHistoryChart history={data.model_history} />

          {data.fallback_chain.length > 0 && (
            <FallbackChainViz chain={data.fallback_chain} />
          )}

          <div>
            <h2 className="mb-3 text-lg font-semibold text-white/80">
              Key Health
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.keys.map((key) => (
                <KeyCard key={key.key_index} snapshot={key} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
