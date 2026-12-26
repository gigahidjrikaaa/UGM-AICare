"""Unit tests for Google ID token verification (app.core.google_auth)."""

from __future__ import annotations

import base64
import time
from typing import Any

import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import HTTPException
from jose import jwt

from app.core import google_auth

_TEST_CLIENT_ID = "test-client-id.apps.googleusercontent.com"
_TEST_KID = "test-rsa-key-1"


def _int_to_b64url(value: int) -> str:
    length = (value.bit_length() + 7) // 8
    return base64.urlsafe_b64encode(value.to_bytes(length, "big")).rstrip(b"=").decode("ascii")


def _generate_rsa_pair() -> tuple[bytes, dict[str, Any]]:
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    private_pem = private_key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    )
    pub_numbers = private_key.public_key().public_numbers()
    jwk_dict = {
        "kty": "RSA",
        "use": "sig",
        "alg": "RS256",
        "kid": _TEST_KID,
        "n": _int_to_b64url(pub_numbers.n),
        "e": _int_to_b64url(pub_numbers.e),
    }
    return private_pem, jwk_dict


@pytest.fixture()
def rsa_google_fixture(monkeypatch: pytest.MonkeyPatch) -> bytes:
    private_pem, jwk_dict = _generate_rsa_pair()

    async def _fake_fetch_jwks() -> dict[str, Any]:
        return {"keys": [jwk_dict]}

    monkeypatch.setattr(google_auth, "_fetch_google_jwks", _fake_fetch_jwks)
    monkeypatch.setattr(google_auth.settings, "google_client_id", _TEST_CLIENT_ID)
    return private_pem


def _sign_token(private_pem: bytes, overrides: dict[str, Any] | None = None) -> str:
    now = int(time.time())
    claims: dict[str, Any] = {
        "iss": "https://accounts.google.com",
        "aud": _TEST_CLIENT_ID,
        "sub": "109876543210987654321",
        "email": "student@ugm.ac.id",
        "email_verified": True,
        "iat": now - 10,
        "exp": now + 3600,
    }
    if overrides:
        claims.update(overrides)
    return jwt.encode(claims, private_pem, algorithm="RS256", headers={"kid": _TEST_KID})


@pytest.mark.asyncio
async def test_verify_google_id_token_accepts_token_with_at_hash(rsa_google_fixture: bytes) -> None:
    token = _sign_token(rsa_google_fixture, {"at_hash": "dummy-at-hash"})
    claims = await google_auth.verify_google_id_token(token)
    assert claims["sub"] == "109876543210987654321"
    assert claims["email"] == "student@ugm.ac.id"
    assert claims["email_verified"] is True


@pytest.mark.asyncio
async def test_verify_google_id_token_rejects_wrong_audience(rsa_google_fixture: bytes) -> None:
    token = _sign_token(rsa_google_fixture, {"aud": "other-client-id.apps.googleusercontent.com"})
    with pytest.raises(HTTPException) as exc_info:
        await google_auth.verify_google_id_token(token)
    assert exc_info.value.status_code == 401


@pytest.mark.asyncio
async def test_verify_google_id_token_rejects_wrong_issuer(rsa_google_fixture: bytes) -> None:
    token = _sign_token(rsa_google_fixture, {"iss": "https://evil.example.com"})
    with pytest.raises(HTTPException) as exc_info:
        await google_auth.verify_google_id_token(token)
    assert exc_info.value.status_code == 401


@pytest.mark.asyncio
async def test_verify_google_id_token_rejects_unverified_email(rsa_google_fixture: bytes) -> None:
    token = _sign_token(rsa_google_fixture, {"email_verified": False})
    with pytest.raises(HTTPException) as exc_info:
        await google_auth.verify_google_id_token(token)
    assert exc_info.value.status_code == 401


@pytest.mark.asyncio
async def test_verify_google_id_token_rejects_expired_token(rsa_google_fixture: bytes) -> None:
    now = int(time.time())
    token = _sign_token(rsa_google_fixture, {"iat": now - 7200, "exp": now - 3600})
    with pytest.raises(HTTPException) as exc_info:
        await google_auth.verify_google_id_token(token)
    assert exc_info.value.status_code == 401
