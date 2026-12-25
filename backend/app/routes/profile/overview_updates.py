"""Normalized table mutation helpers for profile overview updates."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Dict

from sqlalchemy.ext.asyncio import AsyncSession

from app.models import (
    User,
    UserClinicalRecord,
    UserConsentLedger,
    UserEmergencyContact,
    UserPreferences,
    UserProfile,
)

from .helpers import _normalize_optional_string

PROFILE_FIELDS = {
    "preferred_name",
    "pronouns",
    "profile_photo_url",
    "phone",
    "alternate_phone",
    "city",
    "university",
    "major",
    "year_of_study",
}
PREFERENCE_FIELDS = {
    "preferred_language",
    "preferred_timezone",
    "accessibility_needs",
    "communication_preferences",
    "interface_preferences",
}
EMERGENCY_CONTACT_FIELDS = {
    "emergency_contact_name",
    "emergency_contact_relationship",
    "emergency_contact_phone",
    "emergency_contact_email",
}
CONSENT_FIELDS = {
    "consent_data_sharing",
    "consent_research",
    "consent_emergency_contact",
    "consent_marketing",
    "consent_ai_memory",
    "consent_proactive_chat",
    "consent_peer_support",
}
CLINICAL_FIELDS = {
    "safety_plan_notes",
    "current_therapist_name",
    "current_therapist_contact",
    "therapy_modality",
    "therapy_frequency",
    "therapy_notes",
    "aicare_team_notes",
}


def apply_profile_updates(user: User, data: Dict[str, Any], db: AsyncSession) -> bool:
    """Apply UserProfile field updates and return True if mutated."""
    updated = False
    for field in PROFILE_FIELDS:
        if field not in data:
            continue
        if not user.profile:
            user.profile = UserProfile(user_id=user.id, country="Indonesia")
            db.add(user.profile)
        if field == "year_of_study":
            raw_value = data.get(field)
            try:
                normalized_int = int(str(raw_value).strip()) if raw_value is not None else None
            except Exception:
                normalized_int = None
            user.profile.year_of_study = normalized_int
        else:
            setattr(user.profile, field, _normalize_optional_string(data.get(field)))
        updated = True
    return updated


def apply_preference_updates(user: User, data: Dict[str, Any], db: AsyncSession) -> bool:
    """Apply UserPreferences field updates and return True if mutated."""
    updated = False
    for field in PREFERENCE_FIELDS:
        if field not in data:
            continue
        if not user.preferences:
            user.preferences = UserPreferences(
                user_id=user.id,
                preferred_language="id",
                preferred_timezone="Asia/Jakarta",
                aika_personality="empathetic",
                aika_response_length="balanced",
            )
            db.add(user.preferences)
        normalized = _normalize_optional_string(data.get(field))
        prefs_field = "accessibility_notes" if field == "accessibility_needs" else field
        setattr(user.preferences, prefs_field, normalized)
        updated = True
    return updated


def apply_emergency_contact_updates(user: User, data: Dict[str, Any], db: AsyncSession) -> bool:
    """Apply UserEmergencyContact updates and return True if mutated."""
    emergency_data = {k: data.get(k) for k in EMERGENCY_CONTACT_FIELDS if k in data}
    if not emergency_data:
        return False

    normalized_emergency = {}
    if "emergency_contact_name" in emergency_data:
        normalized_emergency["full_name"] = emergency_data["emergency_contact_name"]
    if "emergency_contact_relationship" in emergency_data:
        normalized_emergency["relationship_to_user"] = emergency_data["emergency_contact_relationship"]
    if "emergency_contact_phone" in emergency_data:
        normalized_emergency["phone"] = emergency_data["emergency_contact_phone"]
    if "emergency_contact_email" in emergency_data:
        normalized_emergency["email"] = emergency_data["emergency_contact_email"]

    if user.emergency_contacts:
        primary_contact = user.emergency_contacts[0]
        for field, value in normalized_emergency.items():
            setattr(primary_contact, field, _normalize_optional_string(value))
    else:
        new_contact = UserEmergencyContact(user_id=user.id)
        for field, value in normalized_emergency.items():
            normalized_value = _normalize_optional_string(value)
            if normalized_value is not None:
                setattr(new_contact, field, normalized_value)
        db.add(new_contact)
    return True


def apply_consent_updates(user: User, data: Dict[str, Any], db: AsyncSession) -> bool:
    """Apply consent flags and append audit entries to UserConsentLedger."""
    updated = False
    for field in CONSENT_FIELDS:
        if field in data and data[field] is not None:
            setattr(user, field, data[field])
            consent_entry = UserConsentLedger(
                user_id=user.id,
                consent_type=field.replace("consent_", ""),
                granted=data[field],
                consent_version="v1.0",
                consent_language=(user.preferences.preferred_language if user.preferences else "id"),
                consent_method="profile_update",
                timestamp=datetime.utcnow(),
            )
            db.add(consent_entry)
            updated = True
    return updated


def apply_clinical_updates(user: User, data: Dict[str, Any], db: AsyncSession) -> bool:
    """Apply UserClinicalRecord field updates and return True if mutated."""
    clinical_data = {k: data.get(k) for k in CLINICAL_FIELDS if k in data}
    if not clinical_data:
        return False

    if not user.clinical_record:
        user.clinical_record = UserClinicalRecord(user_id=user.id)
        db.add(user.clinical_record)

    if "safety_plan_notes" in clinical_data:
        user.clinical_record.safety_plan_notes = _normalize_optional_string(clinical_data.get("safety_plan_notes"))
    if "current_therapist_name" in clinical_data:
        user.clinical_record.external_therapist_name = _normalize_optional_string(clinical_data.get("current_therapist_name"))
    if "current_therapist_contact" in clinical_data:
        user.clinical_record.external_therapist_contact = _normalize_optional_string(clinical_data.get("current_therapist_contact"))
    if "therapy_modality" in clinical_data:
        user.clinical_record.therapy_modality = _normalize_optional_string(clinical_data.get("therapy_modality"))
    if "therapy_frequency" in clinical_data:
        user.clinical_record.therapy_frequency = _normalize_optional_string(clinical_data.get("therapy_frequency"))
    if "therapy_notes" in clinical_data:
        setattr(user.clinical_record, "therapy_notes", _normalize_optional_string(clinical_data.get("therapy_notes")))
    if "aicare_team_notes" in clinical_data:
        user.clinical_record.aicare_team_notes = _normalize_optional_string(clinical_data.get("aicare_team_notes"))
    return True
