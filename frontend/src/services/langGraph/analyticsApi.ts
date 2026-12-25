import apiClient from '../api';
import type {
  AnalyticsOverviewResponse,
  ExecutionDetails,
  ExecutionHistoryFilters,
  ExecutionHistoryResponse,
  MetricsTrend,
  PerformanceBottleneck,
  SystemAlert,
} from './analyticsTypes';

/** Get analytics overview for specified time period */
export const getAnalyticsOverview = async (
  days: number = 7
): Promise<AnalyticsOverviewResponse> => {
  const response = await apiClient.get<AnalyticsOverviewResponse>(
    `/admin/langgraph/analytics/overview?days=${days}`
  );
  return response.data;
};

/** Get execution history with filtering and pagination */
export const getExecutionHistory = async (
  filters: ExecutionHistoryFilters = {}
): Promise<ExecutionHistoryResponse> => {
  const params = new URLSearchParams();
  if (filters.limit) params.append('limit', String(filters.limit));
  if (filters.offset) params.append('offset', String(filters.offset));
  if (filters.status) params.append('status', filters.status);
  if (filters.graph_name) params.append('graph_name', filters.graph_name);

  const response = await apiClient.get<ExecutionHistoryResponse>(
    `/admin/langgraph/executions/history?${params.toString()}`
  );
  return response.data;
};

/** Get detailed execution information including node/edge traces */
export const getExecutionDetails = async (
  executionId: string
): Promise<{ success: boolean; data: ExecutionDetails }> => {
  const response = await apiClient.get<{ success: boolean; data: ExecutionDetails }>(
    `/admin/langgraph/executions/${executionId}/details`
  );
  return response.data;
};

/** Get performance bottleneck analysis */
export const getPerformanceBottlenecks = async (): Promise<{
  success: boolean;
  data: PerformanceBottleneck[];
}> => {
  const response = await apiClient.get<{
    success: boolean;
    data: PerformanceBottleneck[];
  }>('/admin/langgraph/performance/bottlenecks');
  return response.data;
};

/** Get active system alerts */
export const getAlerts = async (): Promise<{
  success: boolean;
  data: SystemAlert[];
}> => {
  const response = await apiClient.get<{
    success: boolean;
    data: SystemAlert[];
  }>('/admin/langgraph/alerts');
  return response.data;
};

/** Resolve a system alert */
export const resolveAlert = async (
  alertId: number
): Promise<{ success: boolean; message: string }> => {
  const response = await apiClient.post<{ success: boolean; message: string }>(
    `/admin/langgraph/alerts/${alertId}/resolve`
  );
  return response.data;
};

/** Get metrics trends over time */
export const getMetricsTrends = async (): Promise<{
  success: boolean;
  data: MetricsTrend[];
}> => {
  const response = await apiClient.get<{
    success: boolean;
    data: MetricsTrend[];
  }>('/admin/langgraph/metrics/trends');
  return response.data;
};
