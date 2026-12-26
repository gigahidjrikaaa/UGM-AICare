"""S3-compatible object storage client (Cloudflare R2, S3, or legacy MinIO).

Uses ``boto3`` with SigV4 signing so production runs against Cloudflare R2
while local development can continue using MinIO (or any S3-compatible server)
purely via environment variables.
"""
from __future__ import annotations

import asyncio
import logging
import os
from dataclasses import dataclass
from functools import lru_cache
from typing import Any, Optional

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError
from fastapi import HTTPException

logger = logging.getLogger(__name__)

OBJECT_STORAGE_BACKENDS: frozenset[str] = frozenset({"r2", "s3", "minio"})

_MIN_PRESIGN_SECONDS = 60
_MAX_PRESIGN_SECONDS = 3600
_NOT_FOUND_CODES: frozenset[str] = frozenset({"404", "NoSuchKey", "NotFound"})


@dataclass(frozen=True)
class ObjectStorageConfig:
    """Resolved object storage connection and behavior settings."""

    endpoint_url: str
    access_key_id: str
    secret_access_key: str
    bucket: str
    region: str
    backend: str
    auto_create_bucket: bool


def _parse_bool(value: Optional[str]) -> Optional[bool]:
    if value is None or not value.strip():
        return None
    normalized = value.strip().lower()
    if normalized in {"1", "true", "t", "yes", "y", "on"}:
        return True
    if normalized in {"0", "false", "f", "no", "n", "off"}:
        return False
    return None


def _with_scheme(raw_endpoint: str, *, secure: bool) -> str:
    endpoint = raw_endpoint.strip().rstrip("/")
    if not endpoint:
        return ""
    if endpoint.startswith("http://") or endpoint.startswith("https://"):
        return endpoint
    scheme = "https" if secure else "http"
    return f"{scheme}://{endpoint}"


def resolve_storage_config() -> ObjectStorageConfig:
    """Resolve object storage config preferring generic / R2 vars over legacy MINIO_*."""
    r2_account_id = (os.getenv("R2_ACCOUNT_ID") or "").strip()
    generic_endpoint = (os.getenv("OBJECT_STORAGE_ENDPOINT") or "").strip()
    legacy_minio_endpoint = (os.getenv("MINIO_ENDPOINT") or "").strip()
    legacy_minio_secure = _parse_bool(os.getenv("MINIO_SECURE")) is True

    used_legacy_minio = False
    if generic_endpoint:
        endpoint_url = _with_scheme(generic_endpoint, secure=True)
    elif r2_account_id:
        endpoint_url = f"https://{r2_account_id}.r2.cloudflarestorage.com"
    elif legacy_minio_endpoint:
        endpoint_url = _with_scheme(legacy_minio_endpoint, secure=legacy_minio_secure)
        used_legacy_minio = True
    else:
        endpoint_url = ""

    access_key_id = (
        os.getenv("OBJECT_STORAGE_ACCESS_KEY_ID")
        or os.getenv("R2_ACCESS_KEY_ID")
        or os.getenv("MINIO_ACCESS_KEY")
        or ""
    ).strip()
    secret_access_key = (
        os.getenv("OBJECT_STORAGE_SECRET_ACCESS_KEY")
        or os.getenv("R2_SECRET_ACCESS_KEY")
        or os.getenv("MINIO_SECRET_KEY")
        or ""
    ).strip()
    bucket = (
        os.getenv("OBJECT_STORAGE_BUCKET")
        or os.getenv("R2_BUCKET")
        or os.getenv("MINIO_BUCKET")
        or "content-resources"
    ).strip()
    region = (os.getenv("OBJECT_STORAGE_REGION") or "auto").strip() or "auto"

    explicit_backend = (os.getenv("OBJECT_STORAGE_BACKEND") or "").strip().lower()
    if explicit_backend in OBJECT_STORAGE_BACKENDS:
        backend = explicit_backend
    elif r2_account_id or ".r2.cloudflarestorage.com" in endpoint_url.lower():
        backend = "r2"
    elif used_legacy_minio:
        backend = "minio"
    else:
        backend = "s3"

    app_env = (os.getenv("APP_ENV") or "development").strip().lower()
    explicit_auto_create = _parse_bool(os.getenv("OBJECT_STORAGE_AUTO_CREATE_BUCKET"))
    if explicit_auto_create is not None:
        auto_create_bucket = explicit_auto_create
    elif backend == "r2" or app_env in {"production", "prod"}:
        auto_create_bucket = False
    else:
        auto_create_bucket = backend == "minio"

    if not endpoint_url or not access_key_id or not secret_access_key:
        raise RuntimeError("Object storage configuration is incomplete")

    return ObjectStorageConfig(
        endpoint_url=endpoint_url,
        access_key_id=access_key_id,
        secret_access_key=secret_access_key,
        bucket=bucket,
        region=region,
        backend=backend,
        auto_create_bucket=auto_create_bucket,
    )


@lru_cache(maxsize=1)
def get_s3_client() -> Any:
    """Return a cached boto3 S3 client configured with SigV4 signing."""
    cfg = resolve_storage_config()
    return boto3.client(
        "s3",
        endpoint_url=cfg.endpoint_url,
        aws_access_key_id=cfg.access_key_id,
        aws_secret_access_key=cfg.secret_access_key,
        region_name=cfg.region,
        config=Config(
            signature_version="s3v4",
            s3={"addressing_style": "path"},
        ),
    )


def clear_storage_client_cache() -> None:
    """Clear the cached S3 client (used in tests or after config rotation)."""
    cache_clear = getattr(get_s3_client, "cache_clear", None)
    if callable(cache_clear):
        cache_clear()


def get_storage_bucket_name() -> str:
    """Return the configured default bucket name without requiring full credentials."""
    return (
        os.getenv("OBJECT_STORAGE_BUCKET")
        or os.getenv("R2_BUCKET")
        or os.getenv("MINIO_BUCKET")
        or "content-resources"
    ).strip()


def get_storage_backend_name() -> str:
    """Return the active storage backend identifier (``r2``, ``s3``, or ``minio``)."""
    explicit_backend = (os.getenv("OBJECT_STORAGE_BACKEND") or "").strip().lower()
    if explicit_backend in OBJECT_STORAGE_BACKENDS:
        return explicit_backend
    r2_account_id = (os.getenv("R2_ACCOUNT_ID") or "").strip()
    generic_endpoint = (os.getenv("OBJECT_STORAGE_ENDPOINT") or "").strip().lower()
    if r2_account_id or ".r2.cloudflarestorage.com" in generic_endpoint:
        return "r2"
    if (os.getenv("MINIO_ENDPOINT") or "").strip() and not generic_endpoint:
        return "minio"
    return "s3"


def _error_code(exc: ClientError) -> str:
    return str(exc.response.get("Error", {}).get("Code", ""))


async def _ensure_bucket(client: Any, bucket: str) -> None:
    def _check_and_create() -> None:
        try:
            client.head_bucket(Bucket=bucket)
        except ClientError as exc:
            if _error_code(exc) in _NOT_FOUND_CODES:
                client.create_bucket(Bucket=bucket)
            else:
                raise

    await asyncio.to_thread(_check_and_create)


async def upload_object(
    data: bytes,
    *,
    key: str,
    content_type: str,
    bucket: Optional[str] = None,
) -> tuple[str, str]:
    """Upload raw bytes to object storage and return ``(bucket, key)``."""
    cfg = resolve_storage_config()
    target_bucket = (bucket or cfg.bucket).strip()
    client = get_s3_client()

    if cfg.auto_create_bucket:
        await _ensure_bucket(client, target_bucket)

    def _put() -> None:
        client.put_object(
            Bucket=target_bucket,
            Key=key,
            Body=data,
            ContentType=content_type,
        )

    await asyncio.to_thread(_put)
    return target_bucket, key


async def download_object(bucket: str, key: str) -> bytes:
    """Download raw bytes for ``(bucket, key)`` with safe HTTP error mapping."""
    client = get_s3_client()

    def _get() -> bytes:
        response = client.get_object(Bucket=bucket, Key=key)
        body = response["Body"]
        try:
            return bytes(body.read())
        finally:
            close = getattr(body, "close", None)
            if callable(close):
                close()

    try:
        return await asyncio.to_thread(_get)
    except ClientError as exc:
        code = _error_code(exc)
        if code in _NOT_FOUND_CODES:
            raise HTTPException(status_code=404, detail="Stored object not found") from exc
        logger.error(
            "Object storage read failed (bucket=%s, key=%s, code=%s)",
            bucket,
            key,
            code,
            exc_info=True,
        )
        raise HTTPException(status_code=502, detail="Object storage read failed") from exc


async def delete_object(bucket: str, key: str) -> None:
    """Best-effort delete of ``(bucket, key)`` from object storage."""
    client = get_s3_client()

    def _delete() -> None:
        try:
            client.delete_object(Bucket=bucket, Key=key)
        except ClientError as exc:
            logger.warning(
                "Failed to delete object %s from bucket %s: %s",
                key,
                bucket,
                _error_code(exc),
            )

    await asyncio.to_thread(_delete)


async def generate_presigned_url(
    bucket: str,
    key: str,
    *,
    expires_in: int = 300,
) -> str:
    """Generate a short-lived SigV4 presigned GET URL (clamped 60..3600s)."""
    ttl = max(_MIN_PRESIGN_SECONDS, min(_MAX_PRESIGN_SECONDS, int(expires_in)))
    client = get_s3_client()

    def _sign() -> str:
        return str(
            client.generate_presigned_url(
                "get_object",
                Params={"Bucket": bucket, "Key": key},
                ExpiresIn=ttl,
            )
        )

    return await asyncio.to_thread(_sign)
