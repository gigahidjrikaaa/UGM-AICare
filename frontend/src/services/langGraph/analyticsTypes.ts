export interface AnalyticsOverviewResponse {
  success: boolean;
  data: {
    period_days: number;
    total_executions: number;
    successful_executions: number;
    success_rate_percent: number;
    average_execution_time_ms: number;
    total_cost_usd: number;
    total_prompt_tokens: number;
    total_completion_tokens: number;
    decision_parse_health?: {
      period_days: number;
      total_attempts: number;
      failed_parses: number;
      repaired_parses: number;
      unrecovered_parses: number;
      parse_failure_rate_percent: number;
      unrecovered_rate_percent: number;
      repair_recovery_rate_percent: number;
      warning_threshold_percent: number;
      critical_threshold_percent: number;
      status: 'healthy' | 'degraded' | 'critical' | 'unknown';
    };
    most_active_nodes: Array<{
      node_name: string;
      execution_count: number;
      avg_time_ms: number;
      success_rate_percent: number;
    }>;
  };
  generated_at: string;
}

export interface ExecutionHistoryFilters {
  limit?: number;
  offset?: number;
  status?: 'completed' | 'failed' | 'running';
  graph_name?: 'sta' | 'orchestrator' | 'cma' | 'tca' | 'ia' | 'aika';
}

export interface ExecutionHistoryItem {
  execution_id: string;
  graph_name: string;
  status: string;
  started_at: string;
  completed_at?: string;
  total_execution_time_ms?: number;
  total_nodes_executed: number;
  failed_nodes: number;
  success_rate: number;
  tokens: {
    prompt: number;
    completion: number;
    total: number;
  };
  cost_usd: number;
  agent_run_id?: string;
  error_message?: string;
}

export interface ExecutionHistoryResponse {
  success: boolean;
  data: ExecutionHistoryItem[];
  pagination: {
    limit: number;
    offset: number;
    returned: number;
  };
}

export interface ExecutionDetails {
  execution: {
    execution_id: string;
    graph_name: string;
    status: string;
    started_at: string;
    completed_at?: string;
    total_execution_time_ms?: number;
    input_data?: Record<string, unknown>;
    output_data?: Record<string, unknown>;
    execution_context?: Record<string, unknown>;
    error_message?: string;
  };
  nodes: Array<{
    node_id: string;
    agent_id: string;
    status: string;
    started_at: string;
    completed_at?: string;
    execution_time_ms?: number;
    input_data?: Record<string, unknown>;
    output_data?: Record<string, unknown>;
    error_message?: string;
    custom_metrics?: Record<string, unknown>;
  }>;
  edges: Array<{
    edge_id: string;
    source_node_id: string;
    target_node_id: string;
    edge_type: string;
    triggered_at: string;
    evaluation_result?: boolean;
    condition_expression?: string;
  }>;
  metrics: Array<{
    metric_name: string;
    metric_value: number;
    recorded_at: string;
  }>;
}

export interface PerformanceBottleneck {
  node_name: string;
  avg_execution_time_ms: number;
  max_execution_time_ms: number;
  execution_count: number;
  p95_execution_time_ms: number;
  bottleneck_severity: 'low' | 'medium' | 'high';
}

export interface SystemAlert {
  id: number;
  alert_type: string;
  graph_type?: string | null;
  severity: 'info' | 'warning' | 'error' | 'critical';
  message: string;
  execution_id?: string;
  created_at: string;
  resolved_at?: string;
  resolved_by?: string;
  metadata?: Record<string, unknown>;
}

export interface MetricsTrend {
  metric_name: string;
  data_points: Array<{
    timestamp: string;
    value: number;
  }>;
  trend: 'increasing' | 'decreasing' | 'stable';
  change_percent: number;
}
