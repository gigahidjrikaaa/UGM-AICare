"""Data models and alert thresholds for database connection pool monitoring."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Dict


@dataclass
class ConnectionPoolStats:
    """Connection pool statistics."""

    pool_size: int
    checked_out_connections: int
    overflow_connections: int
    invalid_connections: int
    checked_in_connections: int
    total_connections: int
    utilization_percentage: float
    timestamp: datetime


@dataclass
class DatabasePerformanceMetrics:
    """Database performance metrics."""

    active_connections: int
    idle_connections: int
    waiting_connections: int
    slow_queries_count: int
    average_query_time: float
    lock_waits: int
    deadlocks: int
    timestamp: datetime


DEFAULT_ALERT_THRESHOLDS: Dict[str, float] = {
    "high_utilization": 80.0,     # 80% pool utilization
    "slow_query_threshold": 5.0,  # 5 seconds
    "max_waiting_connections": 5,
    "deadlock_threshold": 1,
}
