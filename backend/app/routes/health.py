"""Root, CORS diagnostics, and health-check routes."""
from __future__ import annotations

import os
from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, HTTPException

from app.core.logging_config import get_logger

logger = get_logger(__name__)

router = APIRouter()


@router.get("/")
async def root():
    """Root endpoint for the API."""
    logger.info("Root endpoint accessed")
    return {
        "message": "Welcome to the Aika Chatbot API!",
        "documentation": {
            "swagger_ui": "/docs",
            "redoc": "/redoc",
        },
        "api_base_url": "/api/v1",
    }


@router.get("/cors-test")
async def cors_test():
    """Test endpoint to verify CORS configuration (disabled in production)."""
    if os.getenv("APP_ENV", "development").strip().lower() in {"production", "prod"}:
        raise HTTPException(status_code=404, detail="Not found")
    logger.info("CORS test endpoint accessed")
    return {
        "message": "CORS test successful",
        "origins": os.getenv("ALLOWED_ORIGINS", "*").split(","),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/health")
async def health_check():
    """Health check endpoint for monitoring."""
    logger.info("Health check endpoint accessed")
    app_env = os.getenv("APP_ENV", "development")
    payload = {
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "version": "0.1",
        "description": "Aika Chatbot API - UGM AI Care",
        "api_version": "v1",
        "api_base_url": "/api/v1",
        "environment": app_env,
        "database": {
            "status": "configured" if os.getenv("DATABASE_URL") else "not configured",
        },
    }
    if app_env.strip().lower() not in {"production", "prod"}:
        payload["allowed_origins"] = os.getenv("ALLOWED_ORIGINS", "*").split(",")
    return payload


@router.get("/health/db")
async def db_health_check():
    """Database health check endpoint."""
    logger.info("Database health check endpoint accessed")
    from app.database import check_db_health

    try:
        is_healthy = await check_db_health()
        if is_healthy:
            return {"status": "healthy", "db_status": "connected"}
        return {"status": "unhealthy", "db_status": "not connected"}
    except Exception as e:
        logger.error("Database health check failed: %s", e)
        return {"status": "unhealthy", "db_status": "check failed"}


@router.get("/health/redis")
async def redis_health_check():
    """Redis health check endpoint (sanitized; no internal metrics or raw errors)."""
    logger.info("Redis health check endpoint accessed")
    try:
        import app.main as _main

        redis_client = await _main.get_redis_client()
        pong = await redis_client.ping()

        if not pong:
            return {"status": "unhealthy", "redis_status": "unavailable"}

        return {"status": "healthy", "redis_status": "connected"}
    except Exception:
        logger.error("Redis health check failed", exc_info=True)
        return {"status": "unhealthy", "redis_status": "unavailable"}


@router.get("/health/frontend")
async def frontend_health_check():
    """Frontend health check endpoint."""
    logger.info("Frontend health check endpoint accessed")
    try:
        frontend_url = os.getenv("FRONTEND_URL")
        if not frontend_url:
            raise ValueError("FRONTEND_URL is not set.")

        async with httpx.AsyncClient() as client:
            response = await client.get(frontend_url)
        if response.status_code == 200:
            return {"status": "healthy", "frontend_status": "connected"}
        return {"status": "unhealthy", "frontend_status": f"HTTP {response.status_code}"}
    except Exception:
        logger.error("Frontend health check failed", exc_info=True)
        return {"status": "unhealthy", "frontend_status": "unavailable"}
