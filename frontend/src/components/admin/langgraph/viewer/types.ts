export interface ExecutionState {
  node_id: string;
  status: 'idle' | 'running' | 'completed' | 'failed' | 'cancelled';
  started_at?: string;
  completed_at?: string;
  execution_time_ms?: number;
  error_message?: string;
  metrics?: Record<string, unknown>;
}

export interface EdgeExecutionState {
  edge_id: string;
  triggered: boolean;
  evaluation_result?: boolean;
}

export interface ApiNode {
  id: string;
  type: string;
  data: Record<string, unknown>;
  execution_state?: ExecutionState;
}

export interface ApiEdge {
  source: string;
  target: string;
  data?: Record<string, unknown> | null;
  edge_type?: 'normal' | 'conditional';
  condition?: string;
  execution_state?: EdgeExecutionState;
}

export interface GraphExecutionState {
  graph_id: string;
  execution_id: string;
  status: 'idle' | 'running' | 'completed' | 'failed';
  current_node?: string;
}

export interface GraphState {
  nodes: ApiNode[];
  edges: ApiEdge[];
  execution_state?: GraphExecutionState;
  performance_metrics?: Record<string, Record<string, number>>;
}

export interface AgentNodeData {
  label: string;
  agent: string;
  agentId: string;
  description?: string;
  executionState?: ExecutionState;
}

export const agentPalette: Record<string, string> = {
  orchestrator: '#FF6B6B',
  sta: '#FFCA40',
  tca: '#A855F7',
  cma: '#34D399',
  ia: '#38BDF8',
};

export const agentDisplayOrder = ['orchestrator', 'sta', 'tca', 'cma', 'ia'];
export const columnWidth = 280;
export const agentOffset = 680;
export const rowHeight = 200;
