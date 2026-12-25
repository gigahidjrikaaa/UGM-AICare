export interface SystemHealth {
  status: 'healthy' | 'warning' | 'critical';
  timestamp: string;
  summary: {
    total_endpoints: number;
    total_requests_last_hour: number;
    average_response_time: string;
    overall_success_rate: string;
  };
  alerts: {
    critical: number;
    warning: number;
    info: number;
  };
  top_slow_endpoints: Array<{
    endpoint: string;
    avg_response_time: string;
    requests: number;
  }>;
  top_error_endpoints: Array<{
    endpoint: string;
    error_rate: string;
    total_requests: number;
  }>;
}

export interface DatabaseHealth {
  status: 'healthy' | 'warning' | 'critical';
  timestamp: string;
  pool_stats: {
    size: number;
    active: number;
    idle: number;
    utilization: string;
  };
  performance: {
    active_connections: number;
    idle_connections: number;
    waiting_connections: number;
    slow_queries: number;
    avg_query_time: string;
    lock_waits: number;
  };
  alerts: Array<{
    level: string;
    message: string;
    recommendation: string;
  }>;
  recommendations: string[];
}

export interface CleanupReport {
  summary: {
    total_files_with_issues: number;
    category_totals: Record<string, number>;
    scan_timestamp: string;
  };
  recommendations: string[];
}
