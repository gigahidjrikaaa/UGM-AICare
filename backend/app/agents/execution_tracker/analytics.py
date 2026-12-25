"""Analytics queries and threshold-alerting helpers for ExecutionStateTracker."""
from __future__ import annotations

import asyncio
import time
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

from sqlalchemy import and_, func, select

from .models import (
    LangGraphAlert,
    LangGraphExecution,
    LangGraphNodeExecution,
    LangGraphPerformanceMetric,
)
from .persistence import _get_session_factory


class ExecutionAnalyticsMixin:
    """Quality/performance threshold checks and historical analytics queries."""

    _alert_thresholds: Dict[str, float]
    _decision_parse_alert_cooldown_s: int
    _last_decision_parse_alert_ts: float

    def _fire_task(self, coro) -> asyncio.Task:
        raise NotImplementedError

    async def _persist_performance_metric(
        self,
        execution_id: str,
        metric_name: str,
        metric_value: float,
        metric_unit: str,
        metric_category: str = "performance",
        node_id: Optional[str] = None,
    ) -> None:
        raise NotImplementedError

    async def _create_alert(
        self,
        alert_type: str,
        severity: str,
        title: str,
        message: str,
        execution_id: Optional[str] = None,
        threshold_value: Optional[float] = None,
        actual_value: Optional[float] = None,
        metric_name: Optional[str] = None,
    ) -> None:
        raise NotImplementedError

    def record_custom_metric(
        self,
        execution_id: Optional[str],
        metric_name: str,
        metric_value: float,
        *,
        metric_unit: str = "count",
        metric_category: str = "quality",
        node_id: Optional[str] = None,
    ) -> None:
        """Record a custom LangGraph metric when an execution_id is available."""
        if not execution_id:
            return
        self._fire_task(
            self._persist_performance_metric(
                execution_id=execution_id,
                metric_name=metric_name,
                metric_value=metric_value,
                metric_unit=metric_unit,
                metric_category=metric_category,
                node_id=node_id,
            )
        )

    def record_decision_parse_outcome(
        self,
        *,
        execution_id: Optional[str],
        initial_parse_failed: bool,
        repaired: bool,
    ) -> None:
        """Record Aika decision-parse quality metrics and trigger threshold alerts."""
        metric_names = ["aika_decision_parse_attempt"]
        if initial_parse_failed:
            metric_names.append("aika_decision_parse_failed")
        if repaired:
            metric_names.append("aika_decision_parse_repaired")
        if initial_parse_failed and not repaired:
            metric_names.append("aika_decision_parse_unrecovered")

        for metric_name in metric_names:
            self.record_custom_metric(
                execution_id,
                metric_name,
                1.0,
                metric_unit="count",
                metric_category="quality",
                node_id="aika_decision",
            )

        self._fire_task(self._check_decision_parse_failure_threshold(days=1))

    async def _check_decision_parse_failure_threshold(self, *, days: int = 1) -> None:
        """Create warning/critical alerts when parse-failure rate breaches thresholds."""
        try:
            summary = await self.get_decision_parse_health(days=days)
            attempts = int(summary.get("total_attempts", 0))
            failure_rate = float(summary.get("parse_failure_rate_percent", 0.0))

            min_samples = int(self._alert_thresholds["decision_parse_failure_min_samples"])
            if attempts < min_samples:
                return

            severity: Optional[str] = None
            if failure_rate >= float(self._alert_thresholds["decision_parse_failure_critical_percent"]):
                severity = "critical"
            elif failure_rate >= float(self._alert_thresholds["decision_parse_failure_warning_percent"]):
                severity = "warning"

            if severity is None:
                return

            now_ts = time.time()
            if (now_ts - self._last_decision_parse_alert_ts) < self._decision_parse_alert_cooldown_s:
                return

            self._last_decision_parse_alert_ts = now_ts
            threshold_value = (
                float(self._alert_thresholds["decision_parse_failure_critical_percent"])
                if severity == "critical"
                else float(self._alert_thresholds["decision_parse_failure_warning_percent"])
            )

            await self._create_alert(
                alert_type="quality",
                severity=severity,
                title="Aika Decision Parse Failure Rate Elevated",
                message=(
                    f"Decision parse failure rate is {failure_rate:.2f}% over the last {days} day(s) "
                    f"({summary.get('failed_parses', 0)}/{attempts} attempts)."
                ),
                execution_id=None,
                threshold_value=threshold_value,
                actual_value=failure_rate,
                metric_name="aika_decision_parse_failure_rate_percent",
            )
        except Exception as e:
            print(f"Error checking decision parse threshold: {e}")

    def _check_performance_thresholds(self, execution_id: str, execution_time_ms: float) -> None:
        """Check performance thresholds and create alerts if needed."""
        critical_ms = self._alert_thresholds["execution_time_critical_ms"]
        warning_ms = self._alert_thresholds["execution_time_warning_ms"]
        if execution_time_ms > critical_ms:
            self._fire_task(
                self._create_alert(
                    alert_type="performance",
                    severity="critical",
                    title="Critical Execution Time",
                    message=f"Execution took {execution_time_ms:.0f}ms (threshold: {critical_ms:.0f}ms)",
                    execution_id=execution_id,
                    threshold_value=critical_ms,
                    actual_value=execution_time_ms,
                    metric_name="execution_time_ms",
                )
            )
        elif execution_time_ms > warning_ms:
            self._fire_task(
                self._create_alert(
                    alert_type="performance",
                    severity="medium",
                    title="Slow Execution Warning",
                    message=f"Execution took {execution_time_ms:.0f}ms (threshold: {warning_ms:.0f}ms)",
                    execution_id=execution_id,
                    threshold_value=warning_ms,
                    actual_value=execution_time_ms,
                    metric_name="execution_time_ms",
                )
            )

    async def get_execution_analytics(self, days: int = 7) -> Dict[str, Any]:
        """Get execution analytics for the specified period."""
        try:
            async with _get_session_factory()() as db:
                cutoff_date = datetime.now() - timedelta(days=days)

                total_executions = (
                    await db.execute(
                        select(func.count(LangGraphExecution.id)).where(
                            LangGraphExecution.started_at >= cutoff_date
                        )
                    )
                ).scalar() or 0

                successful_executions = (
                    await db.execute(
                        select(func.count(LangGraphExecution.id)).where(
                            and_(
                                LangGraphExecution.started_at >= cutoff_date,
                                LangGraphExecution.status == "completed",
                            )
                        )
                    )
                ).scalar() or 0
                success_rate = (successful_executions / total_executions * 100) if total_executions > 0 else 0

                avg_execution_time = (
                    await db.execute(
                        select(func.avg(LangGraphExecution.total_execution_time_ms)).where(
                            and_(
                                LangGraphExecution.started_at >= cutoff_date,
                                LangGraphExecution.total_execution_time_ms.isnot(None),
                            )
                        )
                    )
                ).scalar() or 0

                node_activity_result = await db.execute(
                    select(
                        LangGraphNodeExecution.node_id,
                        func.count(LangGraphNodeExecution.id).label("execution_count"),
                        func.avg(LangGraphNodeExecution.execution_time_ms).label("avg_time"),
                    )
                    .join(
                        LangGraphExecution,
                        LangGraphNodeExecution.execution_id == LangGraphExecution.execution_id,
                    )
                    .where(LangGraphExecution.started_at >= cutoff_date)
                    .group_by(LangGraphNodeExecution.node_id)
                    .order_by(func.count(LangGraphNodeExecution.id).desc())
                    .limit(10)
                )

                node_activity = [
                    {
                        "node_id": row.node_id,
                        "execution_count": row.execution_count,
                        "avg_execution_time_ms": float(row.avg_time) if row.avg_time else 0,
                    }
                    for row in node_activity_result.all()
                ]

                return {
                    "period_days": days,
                    "total_executions": total_executions,
                    "successful_executions": successful_executions,
                    "success_rate_percent": round(success_rate, 2),
                    "average_execution_time_ms": round(avg_execution_time, 2),
                    "most_active_nodes": node_activity,
                }
        except Exception as e:
            print(f"Error getting execution analytics: {e}")
            return {}

    async def get_decision_parse_health(self, days: int = 7) -> Dict[str, Any]:
        """Return Aika decision JSON parse health summary for dashboard/alerts."""
        warning = float(self._alert_thresholds["decision_parse_failure_warning_percent"])
        critical = float(self._alert_thresholds["decision_parse_failure_critical_percent"])
        try:
            async with _get_session_factory()() as db:
                cutoff_date = datetime.now() - timedelta(days=days)

                async def _sum_metric(metric_name: str) -> float:
                    result = await db.execute(
                        select(func.coalesce(func.sum(LangGraphPerformanceMetric.metric_value), 0.0)).where(
                            and_(
                                LangGraphPerformanceMetric.metric_name == metric_name,
                                LangGraphPerformanceMetric.recorded_at >= cutoff_date,
                            )
                        )
                    )
                    return float(result.scalar() or 0.0)

                attempts = int(await _sum_metric("aika_decision_parse_attempt"))
                failed = int(await _sum_metric("aika_decision_parse_failed"))
                repaired = int(await _sum_metric("aika_decision_parse_repaired"))
                unrecovered = int(await _sum_metric("aika_decision_parse_unrecovered"))

                failure_rate = (failed / attempts * 100.0) if attempts > 0 else 0.0
                unrecovered_rate = (unrecovered / attempts * 100.0) if attempts > 0 else 0.0
                recovery_rate = (repaired / failed * 100.0) if failed > 0 else 0.0

                status = "healthy"
                if attempts >= int(self._alert_thresholds["decision_parse_failure_min_samples"]):
                    if failure_rate >= critical:
                        status = "critical"
                    elif failure_rate >= warning:
                        status = "degraded"

                return {
                    "period_days": days,
                    "total_attempts": attempts,
                    "failed_parses": failed,
                    "repaired_parses": repaired,
                    "unrecovered_parses": unrecovered,
                    "parse_failure_rate_percent": round(failure_rate, 2),
                    "unrecovered_rate_percent": round(unrecovered_rate, 2),
                    "repair_recovery_rate_percent": round(recovery_rate, 2),
                    "warning_threshold_percent": warning,
                    "critical_threshold_percent": critical,
                    "status": status,
                }
        except Exception as e:
            print(f"Error getting decision parse health: {e}")
            return {
                "period_days": days,
                "total_attempts": 0,
                "failed_parses": 0,
                "repaired_parses": 0,
                "unrecovered_parses": 0,
                "parse_failure_rate_percent": 0.0,
                "unrecovered_rate_percent": 0.0,
                "repair_recovery_rate_percent": 0.0,
                "warning_threshold_percent": warning,
                "critical_threshold_percent": critical,
                "status": "unknown",
            }

    async def get_recent_alerts(self, limit: int = 20) -> List[Dict[str, Any]]:
        """Get recent alerts."""
        try:
            async with _get_session_factory()() as db:
                result = await db.execute(
                    select(LangGraphAlert).order_by(LangGraphAlert.created_at.desc()).limit(limit)
                )
                return [
                    {
                        "id": alert.id,
                        "execution_id": alert.execution_id,
                        "alert_type": alert.alert_type,
                        "severity": alert.severity,
                        "title": alert.title,
                        "message": alert.message,
                        "created_at": alert.created_at.isoformat(),
                        "status": alert.status,
                        "threshold_value": alert.threshold_value,
                        "actual_value": alert.actual_value,
                        "metric_name": alert.metric_name,
                    }
                    for alert in result.scalars().all()
                ]
        except Exception as e:
            print(f"Error getting recent alerts: {e}")
            return []
