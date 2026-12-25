"""Alert evaluation and optimization recommendation logic for database monitoring."""
from __future__ import annotations

from typing import Any, Callable, Dict, List, Tuple

from .models import ConnectionPoolStats, DatabasePerformanceMetrics


def evaluate_health_alerts(
    pool_stats: ConnectionPoolStats,
    performance_metrics: DatabasePerformanceMetrics,
    thresholds: Dict[str, float],
) -> Tuple[str, List[Dict[str, str]]]:
    """Evaluate health status and actionable alerts from current DB metrics."""
    alerts: List[Dict[str, str]] = []
    status = "healthy"

    if pool_stats.utilization_percentage > thresholds["high_utilization"]:
        alerts.append(
            {
                "level": "warning",
                "message": f"High connection pool utilization: {pool_stats.utilization_percentage:.1f}%",
                "recommendation": "Consider increasing pool size or optimizing connection usage",
            }
        )
        status = "warning"

    if performance_metrics.slow_queries_count > 0:
        alerts.append(
            {
                "level": "warning",
                "message": f"{performance_metrics.slow_queries_count} slow queries detected",
                "recommendation": "Review and optimize slow queries, check for missing indexes",
            }
        )
        status = "warning"

    if performance_metrics.waiting_connections > thresholds["max_waiting_connections"]:
        alerts.append(
            {
                "level": "critical",
                "message": f"{performance_metrics.waiting_connections} connections waiting",
                "recommendation": "Check for lock contention, optimize queries, or increase connection limits",
            }
        )
        status = "critical"

    if performance_metrics.lock_waits > 0:
        alerts.append(
            {
                "level": "warning",
                "message": f"{performance_metrics.lock_waits} connections waiting for locks",
                "recommendation": "Review transaction patterns and reduce lock duration",
            }
        )
        if status == "healthy":
            status = "warning"

    if performance_metrics.average_query_time > thresholds["slow_query_threshold"]:
        alerts.append(
            {
                "level": "warning",
                "message": f"High average query time: {performance_metrics.average_query_time:.2f}s",
                "recommendation": "Profile and optimize database queries",
            }
        )
        if status == "healthy":
            status = "warning"

    return status, alerts


def generate_optimization_recommendations(
    pool_stats: ConnectionPoolStats,
    performance_metrics: DatabasePerformanceMetrics,
) -> List[str]:
    """Generate optimization recommendations based on metrics."""
    recommendations: List[str] = []

    if pool_stats.utilization_percentage > 70:
        recommendations.append(
            "Consider increasing connection pool size to handle peak loads"
        )

    if pool_stats.overflow_connections > 0:
        recommendations.append(
            "Overflow connections detected - consider increasing base pool size"
        )

    if performance_metrics.average_query_time > 1.0:
        recommendations.append(
            "High average query time detected - review indexes and query optimization"
        )

    if performance_metrics.waiting_connections > 2:
        recommendations.append(
            "Multiple connections waiting - check for lock contention and transaction duration"
        )

    if performance_metrics.idle_connections > pool_stats.pool_size * 0.5:
        recommendations.append(
            "Many idle connections - consider implementing connection lifecycle management"
        )

    if not recommendations:
        recommendations.append(
            "✅ Database performance is optimal - continue monitoring"
        )

    return recommendations


def analyze_pool_optimization(
    metrics_history: List[ConnectionPoolStats],
    performance_history: List[DatabasePerformanceMetrics],
    *,
    get_pool_metric: Callable[[str], float],
    pool: Any,
) -> Dict[str, Any]:
    """Analyze recent history and suggest pool optimization settings."""
    if not metrics_history:
        return {"message": "No metrics available for analysis"}

    recent_metrics = metrics_history[-20:]
    avg_utilization = sum(m.utilization_percentage for m in recent_metrics) / len(recent_metrics)
    max_utilization = max(m.utilization_percentage for m in recent_metrics)
    avg_overflow = sum(m.overflow_connections for m in recent_metrics) / len(recent_metrics)

    suggestions: Dict[str, Any] = {
        "current_analysis": {
            "average_utilization": f"{avg_utilization:.1f}%",
            "peak_utilization": f"{max_utilization:.1f}%",
            "average_overflow": f"{avg_overflow:.1f}",
            "current_pool_size": int(get_pool_metric("size")),
        },
        "recommendations": [],
    }

    if max_utilization > 90:
        current_size = max(int(get_pool_metric("size")), 1)
        new_size = max(int(current_size * 1.5), current_size + 1)
        suggestions["recommendations"].append(
            {
                "setting": "pool_size",
                "current": current_size,
                "recommended": new_size,
                "reason": f"Peak utilization {max_utilization:.1f}% is too high",
            }
        )

    if avg_overflow > 2:
        suggestions["recommendations"].append(
            {
                "setting": "max_overflow",
                "current": getattr(pool, "_max_overflow", "unknown"),
                "recommended": "increase by 5-10",
                "reason": f"Average overflow {avg_overflow:.1f} indicates insufficient overflow capacity",
            }
        )

    if performance_history:
        recent_performance = performance_history[-10:]
        avg_waiting = sum(p.waiting_connections for p in recent_performance) / len(recent_performance)

        if avg_waiting > 1:
            suggestions["recommendations"].append(
                {
                    "setting": "pool_timeout",
                    "current": "check current timeout",
                    "recommended": "reduce to 10-15 seconds",
                    "reason": f"Average {avg_waiting:.1f} waiting connections suggests timeout issues",
                }
            )

    if not suggestions["recommendations"]:
        suggestions["recommendations"].append(
            {"message": "✅ Current pool settings appear optimal based on recent metrics"}
        )

    return suggestions
