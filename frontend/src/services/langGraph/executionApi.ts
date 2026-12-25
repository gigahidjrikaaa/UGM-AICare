import apiClient from '../api';
import type {
  CMAGraphRequest,
  CMAGraphResponse,
  GraphHealthResponse,
  IAGraphRequest,
  IAGraphResponse,
  OrchestratorGraphRequest,
  OrchestratorGraphResponse,
  STAGraphRequest,
  STAGraphResponse,
  TCAGraphRequest,
  TCAGraphResponse,
} from './executionTypes';

/** Execute Safety Triage Agent (STA) workflow */
export const executeSTA = async (request: STAGraphRequest): Promise<STAGraphResponse> => {
  const response = await apiClient.post<STAGraphResponse>('/agents/graph/sta/execute', request);
  return response.data;
};

/** Execute Case Management Agent (CMA) workflow */
export const executeCMA = async (request: CMAGraphRequest): Promise<CMAGraphResponse> => {
  const response = await apiClient.post<CMAGraphResponse>('/agents/graph/cma/execute', request);
  return response.data;
};

/** Execute Therapeutic Coach Agent (TCA) workflow */
export const executeTCA = async (request: TCAGraphRequest): Promise<TCAGraphResponse> => {
  const response = await apiClient.post<TCAGraphResponse>('/agents/graph/tca/execute', request);
  return response.data;
};

/** Execute Orchestrator Graph */
export const executeOrchestrator = async (
  request: OrchestratorGraphRequest
): Promise<OrchestratorGraphResponse> => {
  const response = await apiClient.post<OrchestratorGraphResponse>(
    '/agents/graph/orchestrator/execute',
    request
  );
  return response.data;
};

/** Execute Insights Agent (IA) for privacy-preserving analytics */
export const executeIA = async (request: IAGraphRequest): Promise<IAGraphResponse> => {
  const response = await apiClient.post<IAGraphResponse>('/agents/graph/ia/execute', request);
  return response.data;
};

/** Check health status of a specific LangGraph */
export const getGraphHealth = async (
  graphName: 'sta' | 'orchestrator' | 'ia'
): Promise<GraphHealthResponse> => {
  const response = await apiClient.get<GraphHealthResponse>(
    `/agents/graph/${graphName}/health`
  );
  return response.data;
};
