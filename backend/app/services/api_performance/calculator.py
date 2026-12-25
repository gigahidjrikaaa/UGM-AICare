"""Pure aggregation, alert evaluation, and trend calculation helpers."""
from __future__ import annotations

import statistics
from datetime import datetime
from typing import Dict, List

from .models import EndpointStats, PerformanceAlert, RequestMetrics


def calculate_endpoint_stats(
    endpoint: str,
    method: str,
    metrics: List[RequestMetrics],
) -> EndpointStats:
    """Calculate statistics for a specific endpoint."""
    if not metrics:
        return EndpointStats(
            endpoint=endpoint,
            method=method,
            total_requests=0,
            avg_response_time=0,
            min_response_time=0,
            max_response_time=0,
            p95_response_time=0,
            p99_response_time=0,
            success_rate=0,
            error_rate=0,
            requests_per_minute=0,
            status_code_distribution={},
            last_updated=datetime.utcnow(),
        )

    response_times = [m.duration_ms for m in metrics]
    avg_response_time = statistics.mean(response_times)
    min_response_time = min(response_times)
    max_response_time = max(response_times)

    p95_response_time = (
        statistics.quantiles(response_times, n=20)[18]
        if len(response_times) > 20
        else max_response_time
    )
    p99_response_time = (
        statistics.quantiles(response_times, n=100)[98]
        if len(response_times) > 100
        else max_response_time
    )

    success_count = sum(1 for m in metrics if 200 <= m.status_code < 400)
    error_count = len(metrics) - success_count
    success_rate = (success_count / len(metrics)) * 100
    error_rate = (error_count / len(metrics)) * 100

    time_span = (metrics[-1].timestamp - metrics[0].timestamp).total_seconds() / 60
    requests_per_minute = len(metrics) / max(time_span, 1)

    status_code_distribution: Dict[int, int] = {}
    for metric in metrics:
        status_code_distribution[metric.status_code] = (
            status_code_distribution.get(metric.status_code, 0) + 1
        )

    return EndpointStats(
        endpoint=endpoint,
        method=method,
        total_requests=len(metrics),
        avg_response_time=avg_response_time,
        min_response_time=min_response_time,
        max_response_time=max_response_time,
        p95_response_time=p95_response_time,
        p99_response_time=p99_response_time,
        success_rate=success_rate,
        error_rate=error_rate,
        requests_per_minute=requests_per_minute,
        status_code_distribution=status_code_distribution,
        last_updated=datetime.utcnow(),
    )


def evaluate_performance_alerts(
    endpoint_stats: Dict[str, EndpointStats],
    thresholds: Dict[str, float],
) -> List[PerformanceAlert]:
    """Evaluate active performance alerts across all tracked endpoints."""
    alerts: List[PerformanceAlert] = []

    for stats in endpoint_stats.values():
        if stats.avg_response_time > thresholds["very_slow_response_time"]:
            alerts.append(
                PerformanceAlert(
                    alert_type="slow_response",
                    severity="critical",
                    message=f"Very slow average response time: {stats.avg_response_time:.0f}ms",
                    endpoint=stats.endpoint,
                    threshold=thresholds["very_slow_response_time"],
                    current_value=stats.avg_response_time,
                    timestamp=datetime.utcnow(),
                    suggested_action="Review endpoint performance, check database queries, consider caching",
                )
            )
        elif stats.avg_response_time > thresholds["slow_response_time"]:
            alerts.append(
                PerformanceAlert(
                    alert_type="slow_response",
                    severity="warning",
                    message=f"Slow average response time: {stats.avg_response_time:.0f}ms",
                    endpoint=stats.endpoint,
                    threshold=thresholds["slow_response_time"],
                    current_value=stats.avg_response_time,
                    timestamp=datetime.utcnow(),
                    suggested_action="Monitor endpoint performance, consider optimization",
                )
            )

        if stats.error_rate > thresholds["critical_error_rate"]:
            alerts.append(
                PerformanceAlert(
                    alert_type="high_error_rate",
                    severity="critical",
                    message=f"Critical error rate: {stats.error_rate:.1f}%",
                    endpoint=stats.endpoint,
                    threshold=thresholds["critical_error_rate"],
                    current_value=stats.error_rate,
                    timestamp=datetime.utcnow(),
                    suggested_action="Immediate investigation required - check logs and fix errors",
                )
            )
        elif stats.error_rate > thresholds["high_error_rate"]:
            alerts.append(
                PerformanceAlert(
                    alert_type="high_error_rate",
                    severity="warning",
                    message=f"High error rate: {stats.error_rate:.1f}%",
                    endpoint=stats.endpoint,
                    threshold=thresholds["high_error_rate"],
                    current_value=stats.error_rate,
                    timestamp=datetime.utcnow(),
                    suggested_action="Review error patterns and implement fixes",
                )
            )

        if stats.requests_per_minute > thresholds["high_request_rate"]:
            alerts.append(
                PerformanceAlert(
                    alert_type="high_traffic",
                    severity="info",
                    message=f"High traffic: {stats.requests_per_minute:.1f} req/min",
                    endpoint=stats.endpoint,
                    threshold=thresholds["high_request_rate"],
                    current_value=stats.requests_per_minute,
                    timestamp=datetime.utcnow(),
                    suggested_action="Monitor system resources and consider scaling",
                )
            )

    return alerts


def get_slowest_endpoints(
    endpoint_stats: Dict[str, EndpointStats], limit: int = 5
) -> List[Dict]:
    """Get the slowest endpoints."""
    sorted_endpoints = sorted(
        endpoint_stats.values(),
        key=lambda x: x.avg_response_time,
        reverse=True,
    )
    return [
        {
            "endpoint": f"{stats.method} {stats.endpoint}",
            "avg_response_time": f"{stats.avg_response_time:.0f}ms",
            "requests": stats.total_requests,
        }
        for stats in sorted_endpoints[:limit]
    ]


def get_highest_error_endpoints(
    endpoint_stats: Dict[str, EndpointStats], limit: int = 5
) -> List[Dict]:
    """Get endpoints with highest error rates."""
    sorted_endpoints = sorted(
        [stats for stats in endpoint_stats.values() if stats.error_rate > 0],
        key=lambda x: x.error_rate,
        reverse=True,
    )
    return [
        {
            "endpoint": f"{stats.method} {stats.endpoint}",
            "error_rate": f"{stats.error_rate:.1f}%",
            "total_requests": stats.total_requests,
        }
        for stats in sorted_endpoints[:limit]
    ]


def calculate_trend_direction(trends: List[Dict]) -> str:
    """Calculate if performance is improving or declining."""
    if len(trends) < 2:
        return "insufficient_data"

    mid_point = len(trends) // 2
    first_half_avg_response = statistics.mean([t["avg_response_time"] for t in trends[:mid_point]])
    second_half_avg_response = statistics.mean([t["avg_response_time"] for t in trends[mid_point:]])

    if second_half_avg_response < first_half_avg_response * 0.9:
        return "improving"
    if second_half_avg_response > first_half_avg_response * 1.1:
        return "declining"
    return "stable"
