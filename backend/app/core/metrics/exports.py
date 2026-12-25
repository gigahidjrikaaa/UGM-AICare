"""Prometheus system metadata and registry export helpers."""
from __future__ import annotations

from prometheus_client import CollectorRegistry, Info, REGISTRY, generate_latest

system_info = Info("system_info", "System information")
system_info.info(
    {
        "application": "UGM-AICare",
        "version": "1.0.0",
        "environment": "production",
    }
)


def get_metrics_registry() -> CollectorRegistry:
    """Return the active Prometheus collector registry."""
    return REGISTRY


def render_latest_metrics() -> bytes:
    """Render all registered Prometheus metrics in exposition format."""
    return generate_latest(REGISTRY)
