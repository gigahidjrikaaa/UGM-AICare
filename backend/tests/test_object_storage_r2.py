"""Unit tests for Cloudflare R2 / S3-compatible object storage and content resource guards."""
from __future__ import annotations

import io
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from botocore.exceptions import ClientError
from fastapi import HTTPException, UploadFile

from app.core import object_storage as storage
from app.routes.admin import content_resources as admin_routes
from app.services import content_resource_service as svc

_STORAGE_ENV_KEYS = (
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET",
    "OBJECT_STORAGE_ENDPOINT",
    "OBJECT_STORAGE_ACCESS_KEY_ID",
    "OBJECT_STORAGE_SECRET_ACCESS_KEY",
    "OBJECT_STORAGE_BUCKET",
    "OBJECT_STORAGE_REGION",
    "OBJECT_STORAGE_BACKEND",
    "OBJECT_STORAGE_AUTO_CREATE_BUCKET",
    "MINIO_ENDPOINT",
    "MINIO_ACCESS_KEY",
    "MINIO_SECRET_KEY",
    "MINIO_BUCKET",
    "MINIO_SECURE",
    "APP_ENV",
)


@pytest.fixture(autouse=True)
def _clean_storage_env(monkeypatch: pytest.MonkeyPatch):
    for key in _STORAGE_ENV_KEYS:
        monkeypatch.delenv(key, raising=False)
    storage.clear_storage_client_cache()
    yield
    storage.clear_storage_client_cache()


def _client_error(code: str, operation: str = "GetObject") -> ClientError:
    return ClientError({"Error": {"Code": code, "Message": code}}, operation)


class TestResolveStorageConfig:
    def test_r2_account_id_resolves_endpoint_and_disables_auto_create(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.setenv("R2_ACCOUNT_ID", "abc123account")
        monkeypatch.setenv("R2_ACCESS_KEY_ID", "r2-key")
        monkeypatch.setenv("R2_SECRET_ACCESS_KEY", "r2-secret")
        monkeypatch.setenv("R2_BUCKET", "ugm-aicare-content")

        cfg = storage.resolve_storage_config()
        assert cfg.endpoint_url == "https://abc123account.r2.cloudflarestorage.com"
        assert cfg.access_key_id == "r2-key"
        assert cfg.secret_access_key == "r2-secret"
        assert cfg.bucket == "ugm-aicare-content"
        assert cfg.region == "auto"
        assert cfg.backend == "r2"
        assert cfg.auto_create_bucket is False

    def test_generic_object_storage_overrides_r2_and_minio(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.setenv("OBJECT_STORAGE_ENDPOINT", "https://s3.custom.example")
        monkeypatch.setenv("OBJECT_STORAGE_ACCESS_KEY_ID", "gen-key")
        monkeypatch.setenv("OBJECT_STORAGE_SECRET_ACCESS_KEY", "gen-secret")
        monkeypatch.setenv("OBJECT_STORAGE_BUCKET", "custom-bucket")
        monkeypatch.setenv("OBJECT_STORAGE_REGION", "ap-southeast-1")
        monkeypatch.setenv("OBJECT_STORAGE_BACKEND", "s3")
        monkeypatch.setenv("MINIO_ENDPOINT", "minio:9000")

        cfg = storage.resolve_storage_config()
        assert cfg.endpoint_url == "https://s3.custom.example"
        assert cfg.bucket == "custom-bucket"
        assert cfg.region == "ap-southeast-1"
        assert cfg.backend == "s3"
        assert cfg.auto_create_bucket is False

    def test_legacy_minio_fallback_http_and_https(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.setenv("MINIO_ENDPOINT", "minio:9000")
        monkeypatch.setenv("MINIO_ACCESS_KEY", "m-key")
        monkeypatch.setenv("MINIO_SECRET_KEY", "m-secret")
        monkeypatch.setenv("MINIO_BUCKET", "legacy-bucket")
        monkeypatch.setenv("MINIO_SECURE", "false")

        cfg = storage.resolve_storage_config()
        assert cfg.endpoint_url == "http://minio:9000"
        assert cfg.backend == "minio"
        assert cfg.auto_create_bucket is True

        monkeypatch.setenv("MINIO_SECURE", "true")
        monkeypatch.setenv("APP_ENV", "production")
        cfg_prod = storage.resolve_storage_config()
        assert cfg_prod.endpoint_url == "https://minio:9000"
        assert cfg_prod.auto_create_bucket is False

    def test_incomplete_config_raises_runtime_error(self) -> None:
        with pytest.raises(RuntimeError, match="incomplete"):
            storage.resolve_storage_config()


class TestObjectStorageOperations:
    @pytest.mark.asyncio
    async def test_upload_object_skips_head_bucket_for_r2(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.setenv("R2_ACCOUNT_ID", "acct")
        monkeypatch.setenv("R2_ACCESS_KEY_ID", "k")
        monkeypatch.setenv("R2_SECRET_ACCESS_KEY", "s")
        monkeypatch.setenv("R2_BUCKET", "rag-bucket")

        fake_client = MagicMock()
        monkeypatch.setattr(storage, "get_s3_client", lambda: fake_client)

        bucket, key = await storage.upload_object(
            b"%PDF-1.4 data",
            key="content-resources/doc.pdf",
            content_type="application/pdf",
        )
        assert (bucket, key) == ("rag-bucket", "content-resources/doc.pdf")
        fake_client.head_bucket.assert_not_called()
        fake_client.create_bucket.assert_not_called()
        fake_client.put_object.assert_called_once_with(
            Bucket="rag-bucket",
            Key="content-resources/doc.pdf",
            Body=b"%PDF-1.4 data",
            ContentType="application/pdf",
        )

    @pytest.mark.asyncio
    async def test_upload_object_creates_bucket_when_enabled(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.setenv("MINIO_ENDPOINT", "localhost:9000")
        monkeypatch.setenv("MINIO_ACCESS_KEY", "k")
        monkeypatch.setenv("MINIO_SECRET_KEY", "s")

        fake_client = MagicMock()
        fake_client.head_bucket.side_effect = _client_error("404", "HeadBucket")
        monkeypatch.setattr(storage, "get_s3_client", lambda: fake_client)

        await storage.upload_object(b"hello", key="k.txt", content_type="text/plain")
        fake_client.head_bucket.assert_called_once_with(Bucket="content-resources")
        fake_client.create_bucket.assert_called_once_with(Bucket="content-resources")
        fake_client.put_object.assert_called_once()

    @pytest.mark.asyncio
    async def test_download_object_success_and_error_mapping(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        body = MagicMock()
        body.read.return_value = b"pdf-bytes"
        fake_client = MagicMock()
        fake_client.get_object.return_value = {"Body": body}
        monkeypatch.setattr(storage, "get_s3_client", lambda: fake_client)

        data = await storage.download_object("b", "k")
        assert data == b"pdf-bytes"
        body.close.assert_called_once()

        fake_client.get_object.side_effect = _client_error("NoSuchKey")
        with pytest.raises(HTTPException) as not_found:
            await storage.download_object("b", "missing")
        assert not_found.value.status_code == 404

        fake_client.get_object.side_effect = _client_error("AccessDenied")
        with pytest.raises(HTTPException) as bad_gw:
            await storage.download_object("b", "secret")
        assert bad_gw.value.status_code == 502

    @pytest.mark.asyncio
    async def test_delete_object_swallows_client_error(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        fake_client = MagicMock()
        fake_client.delete_object.side_effect = _client_error("InternalError", "DeleteObject")
        monkeypatch.setattr(storage, "get_s3_client", lambda: fake_client)

        await storage.delete_object("b", "k")
        fake_client.delete_object.assert_called_once_with(Bucket="b", Key="k")

    @pytest.mark.asyncio
    async def test_generate_presigned_url_clamps_ttl(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        fake_client = MagicMock()
        fake_client.generate_presigned_url.return_value = "https://signed.example/obj"
        monkeypatch.setattr(storage, "get_s3_client", lambda: fake_client)

        url_short = await storage.generate_presigned_url("b", "k", expires_in=5)
        assert url_short == "https://signed.example/obj"
        assert fake_client.generate_presigned_url.call_args.kwargs["ExpiresIn"] == 60

        await storage.generate_presigned_url("b", "k", expires_in=99999)
        assert fake_client.generate_presigned_url.call_args.kwargs["ExpiresIn"] == 3600


class TestContentResourceServiceGuards:
    @pytest.mark.asyncio
    async def test_pdf_rejects_oversized_and_non_pdf(self) -> None:
        oversized = UploadFile(
            filename="huge.pdf",
            file=io.BytesIO(b"%PDF-" + b"a" * svc.MAX_PDF_UPLOAD_BYTES),
        )
        with pytest.raises(HTTPException) as too_big:
            await svc.ingest_pdf_resource(oversized)
        assert too_big.value.status_code == 413

        not_pdf = UploadFile(filename="fake.pdf", file=io.BytesIO(b"not a pdf"))
        with pytest.raises(HTTPException) as bad_type:
            await svc.ingest_pdf_resource(not_pdf)
        assert bad_type.value.status_code == 400

    @pytest.mark.asyncio
    async def test_valid_pdf_uses_r2_backend(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.setenv("R2_ACCOUNT_ID", "acct")
        monkeypatch.setattr(svc, "_extract_pdf_text", lambda _data: "Hello RAG")
        monkeypatch.setattr(
            svc,
            "upload_bytes",
            AsyncMock(return_value=("rag-bucket", "content-resources/x.pdf")),
        )

        pdf = UploadFile(filename="guide.pdf", file=io.BytesIO(b"%PDF-1.7 dummy"))
        result = await svc.ingest_pdf_resource(pdf)
        assert result["storage_backend"] == "r2"
        assert result["object_storage_bucket"] == "rag-bucket"
        assert result["object_storage_key"] == "content-resources/x.pdf"
        assert result["processed_content"] == "Hello RAG"

    @pytest.mark.asyncio
    @pytest.mark.parametrize(
        "url",
        [
            "file:///etc/passwd",
            "ftp://example.com/a",
            "http://localhost/admin",
            "http://127.0.0.1:8000/health",
            "http://169.254.169.254/latest/meta-data/",
            "http://10.0.0.1/internal",
            "http://192.168.1.5/router",
            "http://metadata.internal/token",
        ],
    )
    async def test_ssrf_guard_blocks_unsafe_urls(self, url: str) -> None:
        with pytest.raises(HTTPException) as exc:
            await svc._validate_crawl_url(url)
        assert exc.value.status_code == 400


class TestAdminContentResourceRoutes:
    def test_safe_content_disposition_filename(self) -> None:
        assert admin_routes._safe_content_disposition_filename('../../evil"\r\n.pdf', "f") == "evil.pdf"
        assert admin_routes._safe_content_disposition_filename("", "fallback.pdf") == "fallback.pdf"

    @pytest.mark.asyncio
    @pytest.mark.parametrize("backend", ["r2", "s3", "minio"])
    async def test_download_accepts_r2_s3_and_legacy_minio(
        self, monkeypatch: pytest.MonkeyPatch, backend: str
    ) -> None:
        resource = SimpleNamespace(
            id=1,
            storage_backend=backend,
            object_storage_key="content-resources/doc.pdf",
            object_storage_bucket="rag-bucket",
            mime_type="application/pdf",
            source='dir/doc"\r\n.pdf',
        )
        monkeypatch.setattr(svc, "ensure_resource_exists", AsyncMock(return_value=resource))
        download_mock = AsyncMock(return_value=b"%PDF-1.4")
        monkeypatch.setattr(svc, "download_from_storage", download_mock)

        resp = await admin_routes.download_content_resource_file(
            resource_id=1,
            db=MagicMock(),
            admin_user=SimpleNamespace(id=9),
        )
        download_mock.assert_awaited_once_with("rag-bucket", "content-resources/doc.pdf")
        assert resp.headers["content-disposition"] == 'inline; filename="doc.pdf"'
