"""Unified Admin Dashboard endpoints."""
from __future__ import annotations

from fastapi import APIRouter

from .overview_queries import get_overview, router as overview_router
from .trends_queries import get_trends, router as trends_router

router = APIRouter(prefix="/dashboard", tags=["Admin - Dashboard"])
router.include_router(overview_router)
router.include_router(trends_router)

__all__ = [
    "router",
    "get_overview",
    "get_trends",
]
