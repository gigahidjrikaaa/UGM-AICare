"""API performance tracking service and global singleton accessor."""
from __future__ import annotations

import asyncio
import statistics
from collections import defaultdict, deque
from dataclasses import asdict
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

from .calculator import (
    calculate_endpoint_stats,
    calculate_trend_direction,
    evaluate_performance_alerts,
    get_highest_error_endpoints,
    get_slowest_endpoints,
)
from .models import DEFAULT_THRESHOLDS, EndpointStats, PerformanceAlert, RequestMetrics
from .redis_store import get_redis_summary, record_redis_metrics


class APIPerformanceService:
    """Service for tracking and analyzing API performance."""

    def __init__(self, max_metrics_history: int = 10000):
        self.max_metrics_history = max_metrics_history
        self.metrics_history: deque = deque(maxlen=max_metrics_history)
        self.endpoint_stats: Dict[str, EndpointStats] = {}
        self.active_alerts: List[PerformanceAlert] = []
        self.thresholds = dict(DEFAULT_THRESHOLDS)

        self._last_stats_update = datetime.utcnow()
        self._stats_update_interval = 60  # Update stats every minute
        self._redis_ttl_seconds = 3600

    def record_request(
        self,
        endpoint: str,
        method: str,
        status_code: int,
        duration_ms: float,
        user_id: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> None:
        """Record a request metric."""
        metric = RequestMetrics(
            endpoint=endpoint,
            method=method,
            status_code=status_code,
            duration_ms=duration_ms,
            timestamp=datetime.utcnow(),
            user_id=user_id,
            ip_address=ip_address,
            user_agent=user_agent,
        )

        self.metrics_history.append(metric)
        self._update_endpoint_stats_if_needed()

        try:
            loop = asyncio.get_running_loop()
            loop.create_task(self._record_redis_metrics(metric))
        except RuntimeError:
            pass

    async def _record_redis_metrics(self, metric: RequestMetrics) -> None:
        await record_redis_metrics(metric, ttl_seconds=self._redis_ttl_seconds)

    def _update_endpoint_stats_if_needed(self) -> None:
        """Update endpoint statistics if enough time has passed."""
        now = datetime.utcnow()
        if (now - self._last_stats_update).seconds >= self._stats_update_interval:
            self._update_all_endpoint_stats()
            self._check_performance_alerts()
            self._last_stats_update = now

    def _update_all_endpoint_stats(self) -> None:
        """Update statistics for all endpoints."""
        endpoint_metrics: Dict[str, List[RequestMetrics]] = defaultdict(list)
        cutoff_time = datetime.utcnow() - timedelta(hours=1)

        for metric in self.metrics_history:
            if metric.timestamp >= cutoff_time:
                key = f"{metric.method}:{metric.endpoint}"
                endpoint_metrics[key].append(metric)

        for endpoint_key, metrics in endpoint_metrics.items():
            method, endpoint = endpoint_key.split(":", 1)
            self.endpoint_stats[endpoint_key] = self._calculate_endpoint_stats(
                endpoint, method, metrics
            )

    def _calculate_endpoint_stats(
        self,
        endpoint: str,
        method: str,
        metrics: List[RequestMetrics],
    ) -> EndpointStats:
        return calculate_endpoint_stats(endpoint, method, metrics)

    def _check_performance_alerts(self) -> None:
        """Check for performance issues and generate alerts."""
        self.active_alerts = evaluate_performance_alerts(
            self.endpoint_stats, self.thresholds
        )

    def get_performance_summary(self) -> Dict[str, Any]:
        """Get overall API performance summary."""
        if not self.endpoint_stats:
            return {
                "status": "no_data",
                "message": "No performance data available yet",
            }

        all_stats = list(self.endpoint_stats.values())
        total_requests = sum(stats.total_requests for stats in all_stats)
        avg_response_time = statistics.mean([stats.avg_response_time for stats in all_stats])
        overall_success_rate = statistics.mean([stats.success_rate for stats in all_stats])

        critical_alerts = [a for a in self.active_alerts if a.severity == "critical"]
        warning_alerts = [a for a in self.active_alerts if a.severity == "warning"]

        if critical_alerts:
            status = "critical"
        elif warning_alerts:
            status = "warning"
        else:
            status = "healthy"

        return {
            "status": status,
            "timestamp": datetime.utcnow().isoformat(),
            "summary": {
                "total_endpoints": len(self.endpoint_stats),
                "total_requests_last_hour": total_requests,
                "average_response_time": f"{avg_response_time:.0f}ms",
                "overall_success_rate": f"{overall_success_rate:.1f}%",
            },
            "alerts": {
                "critical": len(critical_alerts),
                "warning": len(warning_alerts),
                "info": len([a for a in self.active_alerts if a.severity == "info"]),
            },
            "top_slow_endpoints": self._get_slowest_endpoints(5),
            "top_error_endpoints": self._get_highest_error_endpoints(5),
        }

    async def get_redis_summary(self) -> Dict[str, Any]:
        """Get a lightweight summary from Redis if available."""
        return await get_redis_summary()

    def _get_slowest_endpoints(self, limit: int = 5) -> List[Dict]:
        return get_slowest_endpoints(self.endpoint_stats, limit=limit)

    def _get_highest_error_endpoints(self, limit: int = 5) -> List[Dict]:
        return get_highest_error_endpoints(self.endpoint_stats, limit=limit)

    def get_endpoint_details(self, endpoint: str, method: Optional[str] = None) -> Dict[str, Any]:
        """Get detailed statistics for a specific endpoint."""
        if method:
            key = f"{method}:{endpoint}"
            if key in self.endpoint_stats:
                stats = self.endpoint_stats[key]
                return {
                    "endpoint": endpoint,
                    "method": method,
                    "statistics": asdict(stats),
                    "recent_requests": self._get_recent_requests(endpoint, method, 10),
                }
        else:
            matching_stats = {
                key: stats
                for key, stats in self.endpoint_stats.items()
                if stats.endpoint == endpoint
            }

            if matching_stats:
                return {
                    "endpoint": endpoint,
                    "methods": {
                        stats.method: asdict(stats) for stats in matching_stats.values()
                    },
                }

        return {"error": "Endpoint not found or no data available"}

    def _get_recent_requests(self, endpoint: str, method: str, limit: int) -> List[Dict]:
        """Get recent requests for an endpoint."""
        recent_requests = [
            {
                "status_code": m.status_code,
                "duration_ms": m.duration_ms,
                "timestamp": m.timestamp.isoformat(),
                "user_id": m.user_id,
            }
            for m in reversed(list(self.metrics_history))
            if m.endpoint == endpoint and m.method == method
        ]
        return recent_requests[:limit]

    def get_active_alerts(self) -> List[Dict]:
        """Get all active performance alerts."""
        return [
            {
                "type": alert.alert_type,
                "severity": alert.severity,
                "message": alert.message,
                "endpoint": alert.endpoint,
                "threshold": alert.threshold,
                "current_value": alert.current_value,
                "timestamp": alert.timestamp.isoformat(),
                "suggested_action": alert.suggested_action,
            }
            for alert in self.active_alerts
        ]

    def get_performance_trends(self, hours: int = 24) -> Dict[str, Any]:
        """Get performance trends over time."""
        cutoff_time = datetime.utcnow() - timedelta(hours=hours)

        recent_metrics = [m for m in self.metrics_history if m.timestamp >= cutoff_time]
        if not recent_metrics:
            return {"message": "No data available for the specified time period"}

        hourly_stats: Dict[datetime, List[RequestMetrics]] = defaultdict(list)
        for metric in recent_metrics:
            hour_key = metric.timestamp.replace(minute=0, second=0, microsecond=0)
            hourly_stats[hour_key].append(metric)

        trends = []
        for hour, metrics in sorted(hourly_stats.items()):
            response_times = [m.duration_ms for m in metrics]
            success_count = sum(1 for m in metrics if 200 <= m.status_code < 400)

            trends.append(
                {
                    "hour": hour.isoformat(),
                    "request_count": len(metrics),
                    "avg_response_time": statistics.mean(response_times),
                    "success_rate": (success_count / len(metrics)) * 100 if metrics else 0,
                }
            )

        return {
            "time_period_hours": hours,
            "total_requests": len(recent_metrics),
            "hourly_trends": trends,
            "overall_trend": self._calculate_trend_direction(trends),
        }

    def _calculate_trend_direction(self, trends: List[Dict]) -> str:
        return calculate_trend_direction(trends)


performance_service: Optional[APIPerformanceService] = None


def get_performance_service() -> APIPerformanceService:
    """Get or create the global performance service instance."""
    global performance_service
    if performance_service is None:
        performance_service = APIPerformanceService()
    return performance_service
