"""Pydantic schemas for authentication routes."""
from __future__ import annotations

from typing import Optional

from pydantic import BaseModel


class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict


class UserLoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    phone: Optional[str] = None
    dateOfBirth: Optional[str] = None
    gender: Optional[str] = None
    city: Optional[str] = None
    university: Optional[str] = None
    major: Optional[str] = None
    yearOfStudy: Optional[str] = None
    allowEmailCheckins: Optional[bool] = None


class RegisterResponse(BaseModel):
    message: str
    user_id: int


class ForgotPasswordRequest(BaseModel):
    email: str


class OAuthTokenRequest(BaseModel):
    provider: str
    # Legacy field. Identity decisions now come from the verified id_token;
    # this value is only honored in the hardened legacy migration path.
    provider_account_id: str | None = None
    # Signed Google ID token from the NextAuth account object. Required by
    # default (OAUTH_REQUIRE_ID_TOKEN=true) — see core/google_auth.py.
    id_token: str | None = None
    email: str | None = None
    name: str | None = None
    picture: str | None = None
    role: str | None = None


class ForgotPasswordResponse(BaseModel):
    message: str
