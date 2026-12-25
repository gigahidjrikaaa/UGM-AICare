"""Data models and default thresholds for API performance monitoring."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Dict, Optional


@dataclass
class RequestMetrics:
    """Individual request metrics."""

    endpoint: str
    method: str
    status_code: int
    duration_ms: float
    timestamp: datetime
    user_id: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None


@dataclass
class EndpointStats:
    """Aggregated endpoint statistics."""

    endpoint: str
    method: str
    total_requests: int
    avg_response_time: float
    min_response_time: float
    max_response_time: float
    p95_response_time: float
    p99_response_time: float
    success_rate: float
    error_rate: float
    requests_per_minute: float
    status_code_distribution: Dict[int, int]
    last_updated: datetime


@dataclass
class PerformanceAlert:
    """Performance alert information."""

    alert_type: str
    severity: str
    message: str
    endpoint: str
    threshold: float
    current_value: float
    timestamp: datetime
    suggested_action: str


DEFAULT_THRESHOLDS: Dict[str, float] = {
    "slow_response_time": 2000,       # 2 seconds in ms
    "very_slow_response_time": 5000,  # 5 seconds in ms
    "high_error_rate": 5.0,           # 5% error rate
    "critical_error_rate": 10.0,      # 10% error rate
    "low_success_rate": 95.0,         # Below 95% success rate
    "high_request_rate": 100,         # 100 requests per minute
}
