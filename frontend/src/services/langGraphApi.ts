/**
 * LangGraph Agent API Service
 *
 * Provides access to all LangGraph StateGraph execution endpoints and analytics.
 */

export type {
  CMAGraphRequest,
  CMAGraphResponse,
  GraphHealthResponse,
  IAGraphRequest,
  IAGraphResponse,
  OrchestratorGraphRequest,
  OrchestratorGraphResponse,
  RiskAssessment,
  STAGraphRequest,
  STAGraphResponse,
  TCAGraphRequest,
  TCAGraphResponse,
} from './langGraph/executionTypes';

export type {
  AnalyticsOverviewResponse,
  ExecutionDetails,
  ExecutionHistoryFilters,
  ExecutionHistoryItem,
  ExecutionHistoryResponse,
  MetricsTrend,
  PerformanceBottleneck,
  SystemAlert,
} from './langGraph/analyticsTypes';

import {
  executeCMA,
  executeIA,
  executeOrchestrator,
  executeSTA,
  executeTCA,
  getGraphHealth,
} from './langGraph/executionApi';

import {
  getAlerts,
  getAnalyticsOverview,
  getExecutionDetails,
  getExecutionHistory,
  getMetricsTrends,
  getPerformanceBottlenecks,
  resolveAlert,
} from './langGraph/analyticsApi';

export {
  executeSTA,
  executeCMA,
  executeTCA,
  executeOrchestrator,
  executeIA,
  getGraphHealth,
  getAnalyticsOverview,
  getExecutionHistory,
  getExecutionDetails,
  getPerformanceBottlenecks,
  getAlerts,
  resolveAlert,
  getMetricsTrends,
};

export const langGraphApi = {
  executeSTA,
  executeCMA,
  executeTCA,
  executeOrchestrator,
  executeIA,
  getGraphHealth,
  getAnalyticsOverview,
  getExecutionHistory,
  getExecutionDetails,
  getPerformanceBottlenecks,
  getAlerts,
  resolveAlert,
  getMetricsTrends,
};

export default langGraphApi;
