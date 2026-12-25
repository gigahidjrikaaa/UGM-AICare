"""Pydantic schemas for peer-support routes."""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class PairingRequest(BaseModel):
    case_id: Optional[str] = Field(None, description="Triggering case, if any")


class SupporterOut(BaseModel):
    profile_id: int
    name: str
    peer_bio: Optional[str] = None


class PairingOut(BaseModel):
    id: int
    status: str
    created_at: datetime
    supporter: Optional[SupporterOut] = None
    student_hashed: Optional[str] = None
    case_id: Optional[str] = None
    close_reason: Optional[str] = None


class PairingRequestResponse(BaseModel):
    pairing: PairingOut


class MessageIn(BaseModel):
    content: str = Field(..., min_length=1, max_length=4000)


class MessageOut(BaseModel):
    id: int
    sender_id: int
    sender_role: Optional[str] = None
    content: str
    created_at: datetime
    crisis_flagged: bool = False


class CircleOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    is_active: bool
    is_member: bool = False
    member_count: int = 0


class PeerConsentResponse(BaseModel):
    consent_peer_support: bool
