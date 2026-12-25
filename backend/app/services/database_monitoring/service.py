"""Database connection pool monitoring service and global singleton accessor."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine

from .models import ConnectionPoolStats, DatabasePerformanceMetrics, DEFAULT_ALERT_THRESHOLDS
from .recommendations import (
    analyze_pool_optimization,
    evaluate_health_alerts,
    generate_optimization_recommendations,
)

logger = logging.getLogger(__name__)


class DatabaseMonitoringService:
    """Service for monitoring database connections and performance."""

    def __init__(self, engine: AsyncEngine):
        self.engine = engine
        self.pool = engine.pool
        self.metrics_history: List[ConnectionPoolStats] = []
        self.performance_history: List[DatabasePerformanceMetrics] = []
        self.alert_thresholds = dict(DEFAULT_ALERT_THRESHOLDS)

    def _get_pool_metric(self, method_name: str, default: float = 0.0) -> float:
        """Safely call a pool inspection method with graceful fallback."""
        pool = self.pool
        method = getattr(pool, method_name, None)

        if method is None and hasattr(self.engine, "sync_engine"):
            sync_pool = getattr(self.engine.sync_engine, "pool", None)
            if sync_pool is not None:
                method = getattr(sync_pool, method_name, None)

        if callable(method):
            try:
                result: Any = method()
                if isinstance(result, (int, float)):
                    return float(result)
                if result is None:
                    return default
                if hasattr(result, "__float__"):
                    try:
                        return float(result)  # type: ignore[arg-type]
                    except (TypeError, ValueError):
                        logger.debug(
                            "Pool method %s returned non-convertible value %s",
                            method_name,
                            result,
                        )
                else:
                    logger.debug(
                        "Pool method %s returned non-numeric value %s", method_name, result
                    )
            except Exception as exc:  # pragma: no cover - defensive logging
                logger.debug("Error calling pool.%s: %s", method_name, exc)
        else:
            logger.debug("Pool %s has no method '%s'", type(self.pool).__name__, method_name)

        return default

    async def get_pool_stats(self) -> ConnectionPoolStats:
        """Get current connection pool statistics."""
        pool_size = int(self._get_pool_metric("size"))
        checked_out = int(self._get_pool_metric("checkedout"))
        overflow = int(self._get_pool_metric("overflow"))
        invalid = int(self._get_pool_metric("invalid"))
        checked_in_default = max(pool_size - checked_out, 0)
        checked_in = int(self._get_pool_metric("checkedin", float(checked_in_default)))
        total = pool_size + overflow
        utilization = (checked_out / total * 100) if total > 0 else 0

        stats = ConnectionPoolStats(
            pool_size=pool_size,
            checked_out_connections=checked_out,
            overflow_connections=overflow,
            invalid_connections=invalid,
            checked_in_connections=checked_in,
            total_connections=total,
            utilization_percentage=utilization,
            timestamp=datetime.utcnow(),
        )

        self.metrics_history.append(stats)
        if len(self.metrics_history) > 100:
            self.metrics_history.pop(0)

        return stats

    async def get_database_performance(self) -> DatabasePerformanceMetrics:
        """Get database performance metrics."""
        async with self.engine.begin() as conn:
            try:
                active_query = text("""
                    SELECT count(*) as active_connections
                    FROM pg_stat_activity 
                    WHERE state = 'active' AND pid != pg_backend_pid()
                """)
                idle_query = text("""
                    SELECT count(*) as idle_connections
                    FROM pg_stat_activity 
                    WHERE state = 'idle' AND pid != pg_backend_pid()
                """)
                waiting_query = text("""
                    SELECT count(*) as waiting_connections
                    FROM pg_stat_activity 
                    WHERE wait_event_type IS NOT NULL AND pid != pg_backend_pid()
                """)
                slow_queries_query = text("""
                    SELECT count(*) as slow_queries
                    FROM pg_stat_activity 
                    WHERE state = 'active' 
                    AND query_start < now() - interval '5 seconds'
                    AND pid != pg_backend_pid()
                """)
                avg_query_time_query = text("""
                    SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (now() - query_start))), 0) as avg_time
                    FROM pg_stat_activity 
                    WHERE state = 'active' AND pid != pg_backend_pid()
                """)
                lock_waits_query = text("""
                    SELECT count(*) as lock_waits
                    FROM pg_stat_activity 
                    WHERE wait_event_type = 'Lock' AND pid != pg_backend_pid()
                """)

                active_result = await conn.execute(active_query)
                idle_result = await conn.execute(idle_query)
                waiting_result = await conn.execute(waiting_query)
                slow_result = await conn.execute(slow_queries_query)
                avg_time_result = await conn.execute(avg_query_time_query)
                lock_result = await conn.execute(lock_waits_query)

                active_connections = active_result.scalar() or 0
                idle_connections = idle_result.scalar() or 0
                waiting_connections = waiting_result.scalar() or 0
                slow_queries = slow_result.scalar() or 0
                avg_query_time = float(avg_time_result.scalar() or 0)
                lock_waits = lock_result.scalar() or 0
                deadlocks = 0
            except Exception as e:
                logger.error(f"Error getting database performance metrics: {e}")
                active_connections = idle_connections = waiting_connections = 0
                slow_queries = lock_waits = deadlocks = 0
                avg_query_time = 0.0

        metrics = DatabasePerformanceMetrics(
            active_connections=active_connections,
            idle_connections=idle_connections,
            waiting_connections=waiting_connections,
            slow_queries_count=slow_queries,
            average_query_time=avg_query_time,
            lock_waits=lock_waits,
            deadlocks=deadlocks,
            timestamp=datetime.utcnow(),
        )

        self.performance_history.append(metrics)
        if len(self.performance_history) > 100:
            self.performance_history.pop(0)

        return metrics

    async def check_health(self) -> Dict[str, Any]:
        """Comprehensive database health check."""
        pool_stats = await self.get_pool_stats()
        performance_metrics = await self.get_database_performance()
        status, alerts = evaluate_health_alerts(
            pool_stats, performance_metrics, self.alert_thresholds
        )

        return {
            "status": status,
            "timestamp": datetime.utcnow().isoformat(),
            "pool_stats": {
                "size": pool_stats.pool_size,
                "active": pool_stats.checked_out_connections,
                "idle": pool_stats.checked_in_connections,
                "utilization": f"{pool_stats.utilization_percentage:.1f}%",
            },
            "performance": {
                "active_connections": performance_metrics.active_connections,
                "idle_connections": performance_metrics.idle_connections,
                "waiting_connections": performance_metrics.waiting_connections,
                "slow_queries": performance_metrics.slow_queries_count,
                "avg_query_time": f"{performance_metrics.average_query_time:.2f}s",
                "lock_waits": performance_metrics.lock_waits,
            },
            "alerts": alerts,
            "recommendations": self._generate_optimization_recommendations(
                pool_stats, performance_metrics
            ),
        }

    def _generate_optimization_recommendations(
        self,
        pool_stats: ConnectionPoolStats,
        performance_metrics: DatabasePerformanceMetrics,
    ) -> List[str]:
        return generate_optimization_recommendations(pool_stats, performance_metrics)

    async def get_connection_history(self, hours: int = 24) -> Dict[str, List]:
        """Get connection pool history for the specified time period."""
        cutoff_time = datetime.utcnow() - timedelta(hours=hours)

        filtered_metrics = [m for m in self.metrics_history if m.timestamp >= cutoff_time]
        filtered_performance = [
            p for p in self.performance_history if p.timestamp >= cutoff_time
        ]

        return {
            "pool_history": [
                {
                    "timestamp": m.timestamp.isoformat(),
                    "utilization": m.utilization_percentage,
                    "active": m.checked_out_connections,
                    "total": m.total_connections,
                }
                for m in filtered_metrics
            ],
            "performance_history": [
                {
                    "timestamp": p.timestamp.isoformat(),
                    "active_connections": p.active_connections,
                    "waiting_connections": p.waiting_connections,
                    "avg_query_time": p.average_query_time,
                    "slow_queries": p.slow_queries_count,
                }
                for p in filtered_performance
            ],
        }

    async def optimize_pool_settings(self) -> Dict[str, Any]:
        """Analyze metrics and suggest pool optimization settings."""
        return analyze_pool_optimization(
            self.metrics_history,
            self.performance_history,
            get_pool_metric=self._get_pool_metric,
            pool=self.pool,
        )


monitoring_service: Optional[DatabaseMonitoringService] = None


def get_monitoring_service(engine: AsyncEngine) -> DatabaseMonitoringService:
    """Get or create the global monitoring service instance."""
    global monitoring_service
    if monitoring_service is None or monitoring_service.engine != engine:
        monitoring_service = DatabaseMonitoringService(engine)
    return monitoring_service
