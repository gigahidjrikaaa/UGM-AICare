"""Pydantic schemas for profile endpoints."""
from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel, Field


class SimasterImportRequest(BaseModel):
    """Request schema for importing SIMASTER profile data."""

    nim: Optional[str] = Field(None, description="Student ID (NIM)")
    name: Optional[str] = Field(None, description="Full name from SIMASTER")
    faculty: Optional[str] = Field(None, description="Faculty name")
    major: Optional[str] = Field(None, description="Study program/major")
    year: Optional[str] = Field(None, description="Year of enrollment")
    email: Optional[str] = Field(None, description="Email from SIMASTER")
    photo_url: Optional[str] = Field(None, description="Profile photo URL")


class SimasterImportResponse(BaseModel):
    """Response schema for SIMASTER import."""

    success: bool
    message: str
    updated_fields: List[str]
