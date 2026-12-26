"""Services for managing content resources backed by S3-compatible object storage (Cloudflare R2 / MinIO)."""
from __future__ import annotations

import asyncio
import io
import ipaddress
import logging
import os
import socket
import uuid
from typing import Any, Dict, Optional
from urllib.parse import urlparse

import httpx
from bs4 import BeautifulSoup
from fastapi import HTTPException, UploadFile
from PyPDF2 import PdfReader
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.object_storage import (
    OBJECT_STORAGE_BACKENDS,
    delete_object,
    download_object,
    get_storage_backend_name,
    get_storage_bucket_name,
    upload_object,
)
from app.database import AsyncSessionLocal
from app.domains.mental_health.models import ContentResource

logger = logging.getLogger(__name__)

SUPPORTED_TYPES = {"text", "url", "pdf"}
MAX_PDF_UPLOAD_BYTES = 20 * 1024 * 1024  # 20 MiB
MAX_CRAWL_BYTES = 5 * 1024 * 1024  # 5 MiB

# Backward-compatible aliases during migration from MinIO to generic S3/R2.
get_minio_bucket_name = get_storage_bucket_name
download_from_storage = download_object
download_from_minio = download_object
delete_from_storage = delete_object
delete_from_minio = delete_object


class ResourceIngestionResult(Dict[str, Any]):
    """Dictionary describing processed resource details."""


def _is_disallowed_ip(ip_str: str) -> bool:
    ip = ipaddress.ip_address(ip_str)
    return (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )


async def _validate_crawl_url(url: str) -> None:
    """Reject non-HTTP(S) schemes and private/internal hosts (SSRF guard)."""
    parsed = urlparse((url or "").strip())
    if parsed.scheme.lower() not in {"http", "https"} or not parsed.hostname:
        raise HTTPException(status_code=400, detail="URL is not allowed")

    host = parsed.hostname.strip().lower().rstrip(".")
    if host == "localhost" or host.endswith(".local") or host.endswith(".internal"):
        raise HTTPException(status_code=400, detail="URL is not allowed")

    try:
        ipaddress.ip_address(host)
    except ValueError:
        try:
            addr_info = await asyncio.to_thread(
                socket.getaddrinfo,
                host,
                parsed.port or (443 if parsed.scheme.lower() == "https" else 80),
                proto=socket.IPPROTO_TCP,
            )
        except socket.gaierror as exc:
            raise HTTPException(status_code=400, detail="URL host could not be resolved") from exc

        resolved_ips = {entry[4][0] for entry in addr_info if entry[4]}
        if not resolved_ips or any(_is_disallowed_ip(ip) for ip in resolved_ips):
            raise HTTPException(status_code=400, detail="URL is not allowed")
    else:
        if _is_disallowed_ip(host):
            raise HTTPException(status_code=400, detail="URL is not allowed")


async def upload_bytes(data: bytes, *, filename: Optional[str], content_type: str) -> tuple[str, str]:
    ext = os.path.splitext(filename or "")[1]
    object_name = f"content-resources/{uuid.uuid4()}{ext}"
    return await upload_object(data, key=object_name, content_type=content_type)


async def _crawl_url(url: str) -> tuple[str, str]:
    await _validate_crawl_url(url)
    async with httpx.AsyncClient(timeout=30.0, follow_redirects=False) as client:
        response = await client.get(url)
        if 300 <= response.status_code < 400:
            raise HTTPException(status_code=400, detail="Redirects are not allowed for URL ingestion")
        response.raise_for_status()
        if len(response.content) > MAX_CRAWL_BYTES:
            raise HTTPException(status_code=413, detail="Crawled page exceeds 5 MB limit")
        html = response.text

    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "noscript"]):
        tag.decompose()
    text = "\n".join(chunk.strip() for chunk in soup.stripped_strings)
    return text, html


def _extract_pdf_text(data: bytes) -> str:
    reader = PdfReader(io.BytesIO(data))
    pages = []
    for page in reader.pages:
        try:
            pages.append(page.extract_text() or "")
        except Exception as err:  # pragma: no cover
            logger.warning("Failed to extract page text: %s", err)
    return "\n".join(pages)


async def ingest_text_resource(payload: Dict[str, Any]) -> ResourceIngestionResult:
    return ResourceIngestionResult(
        processed_content=payload.get("content", ""),
        metadata={},
        mime_type="text/plain",
        storage_backend="database",
        object_storage_key=None,
        object_storage_bucket=None,
        chunk_count=0,
    )


async def ingest_url_resource(url: str) -> ResourceIngestionResult:
    text, html = await _crawl_url(url)
    bucket, object_name = await upload_bytes(html.encode("utf-8"), filename="page.html", content_type="text/html")
    return ResourceIngestionResult(
        processed_content=text,
        metadata={"source_url": url},
        mime_type="text/html",
        storage_backend=get_storage_backend_name(),
        object_storage_key=object_name,
        object_storage_bucket=bucket,
        chunk_count=0,
    )


async def ingest_pdf_resource(file: UploadFile) -> ResourceIngestionResult:
    data = await file.read(MAX_PDF_UPLOAD_BYTES + 1)
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded PDF is empty")
    if len(data) > MAX_PDF_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Uploaded PDF exceeds 20 MB limit")
    if not data.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid PDF")
    text = _extract_pdf_text(data)
    bucket, object_name = await upload_bytes(data, filename=file.filename, content_type="application/pdf")
    return ResourceIngestionResult(
        processed_content=text,
        metadata={"filename": file.filename, "bucket": bucket},
        mime_type="application/pdf",
        storage_backend=get_storage_backend_name(),
        object_storage_key=object_name,
        object_storage_bucket=bucket,
        chunk_count=0,
    )


async def enqueue_embedding_job(resource_id: int) -> None:
    """Queue the embedding pipeline as a durable autopilot action.

    Runs via the in-process autopilot worker (retry/backoff/dead-letter) —
    durably via the autopilot queue (retry/dead-letter). Re-enqueueing the same resource resets its
    action to queued, so admin re-uploads re-embed (the pipeline itself is
    idempotent: delete-then-insert chunks).
    """
    import hashlib
    from datetime import datetime, timezone

    from app.domains.mental_health.models.autopilot_actions import AutopilotActionType
    from app.domains.mental_health.models.autopilot_actions import (
        AutopilotAction,
        AutopilotActionStatus,
    )
    from app.domains.mental_health.services.autopilot_action_service import (
        build_idempotency_key,
        enqueue_action,
    )

    logger.info("Queueing embedding job for resource %s", resource_id)

    idempotency_key = build_idempotency_key(f"embed:{resource_id}")

    async with AsyncSessionLocal() as db:
        resource = await db.get(ContentResource, resource_id)
        if resource is None:
            logger.warning("Embedding job skipped; resource %s not found", resource_id)
            return
        resource.embedding_status = "queued"
        await db.commit()

        # Re-trigger semantics: reuse the existing action row if present.
        existing = (
            await db.execute(
                select(AutopilotAction).where(
                    AutopilotAction.idempotency_key == idempotency_key
                )
            )
        ).scalar_one_or_none()

        now = datetime.now(timezone.utc)
        if existing is not None:
            existing.status = AutopilotActionStatus.queued
            existing.retry_count = 0
            existing.next_retry_at = now
            existing.error_message = None
            db.add(existing)
        else:
            await enqueue_action(
                db,
                action_type=AutopilotActionType.content_embedding,
                risk_level="low",
                idempotency_key=idempotency_key,
                payload_json={"resource_id": resource_id},
                commit=False,
            )
        await db.commit()

    logger.info("Embedding job queued for resource %s", resource_id)





async def ensure_resource_exists(db: AsyncSession, resource_id: int) -> ContentResource:
    instance = await db.scalar(select(ContentResource).where(ContentResource.id == resource_id))
    if not instance:
        raise HTTPException(status_code=404, detail="Content resource not found")
    return instance
