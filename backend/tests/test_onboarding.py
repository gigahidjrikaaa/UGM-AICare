"""Onboarding & consent wizard tests: ledger-based detection, completion
writes (flags + append-only ledger with consent_method='onboarding'),
staff-role skip, and the UserProfileOverviewUpdate proactive-chat fix."""
from __future__ import annotations

from datetime import datetime
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi import HTTPException

from app.routes import onboarding as onboarding_module
from app.schemas.user import UserProfileOverviewUpdate


def _student(**overrides) -> SimpleNamespace:
    base = SimpleNamespace(
        id=7,
        role="user",
        preferences=None,
        consent_ai_memory=False,
        consent_proactive_chat=False,
        consent_peer_support=False,
        consent_research=False,
        consent_data_sharing=False,
        allow_email_checkins=True,
        updated_at=None,
    )
    for key, value in overrides.items():
        setattr(base, key, value)
    return base


def _db(status_result) -> MagicMock:
    db = MagicMock()
    db.execute = AsyncMock(return_value=SimpleNamespace(scalar_one_or_none=lambda: status_result))
    db.add = MagicMock()
    db.flush = AsyncMock()
    db.commit = AsyncMock()
    db.refresh = AsyncMock()
    db.rollback = AsyncMock()
    return db


def _added_ledger_rows(db: MagicMock) -> list:
    return [call.args[0] for call in db.add.call_args_list
            if isinstance(call.args[0], onboarding_module.UserConsentLedger)]


@pytest.mark.asyncio
async def test_status_needs_onboarding_for_fresh_user() -> None:
    db = _db(None)  # no ledger row with consent_method="onboarding"

    result = await onboarding_module.get_onboarding_status(db=db, current_user=_student())

    assert result.needs_onboarding is True
    assert result.current.consent_ai_memory is False
    assert result.current.allow_email_checkins is True


@pytest.mark.asyncio
async def test_status_onboarded_when_ledger_row_exists() -> None:
    db = _db(101)  # an existing onboarding ledger row id

    result = await onboarding_module.get_onboarding_status(
        db=db, current_user=_student(consent_ai_memory=True)
    )

    assert result.needs_onboarding is False
    assert result.current.consent_ai_memory is True


@pytest.mark.asyncio
async def test_status_staff_roles_skip_onboarding() -> None:
    for role in ("admin", "counselor", "admin_viewer"):
        db = _db(None)  # even with no ledger row

        result = await onboarding_module.get_onboarding_status(
            db=db, current_user=_student(role=role)
        )

        assert result.needs_onboarding is False, role
        db.execute.assert_not_awaited()


@pytest.mark.asyncio
async def test_complete_writes_flags_and_ledger_rows(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    user = _student(preferences=SimpleNamespace(preferred_language="en"))
    db = _db(None)
    set_checkins = AsyncMock()
    monkeypatch.setattr(onboarding_module, "set_checkins_opt_in", set_checkins)

    payload = onboarding_module.OnboardingCompleteRequest(
        consent_ai_memory=True,
        consent_proactive_chat=True,
        consent_peer_support=False,
        consent_research=True,
        consent_data_sharing=False,
        allow_email_checkins=False,
    )

    result = await onboarding_module.complete_onboarding(payload=payload, db=db, current_user=user)

    # User flags updated from the payload.
    assert user.consent_ai_memory is True
    assert user.consent_proactive_chat is True
    assert user.consent_peer_support is False
    assert user.consent_research is True
    assert user.consent_data_sharing is False
    assert user.allow_email_checkins is False
    assert user.updated_at is not None
    set_checkins.assert_awaited_once()

    # One append-only ledger row per consent, method="onboarding".
    rows = _added_ledger_rows(db)
    assert len(rows) == 5
    by_type = {row.consent_type: row for row in rows}
    assert set(by_type) == {"ai_memory", "proactive_chat", "peer_support", "research", "data_sharing"}
    assert all(row.consent_method == "onboarding" for row in rows)
    assert all(row.consent_version == "v1.0" for row in rows)
    assert all(row.consent_language == "en" for row in rows)
    assert by_type["ai_memory"].granted is True
    assert by_type["peer_support"].granted is False
    db.commit.assert_awaited_once()
    assert "Onboarding selesai" in result.message
    assert result.current.consent_proactive_chat is True


@pytest.mark.asyncio
async def test_complete_defaults_language_to_id_when_no_preferences(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    user = _student(preferences=None)
    db = _db(None)
    monkeypatch.setattr(onboarding_module, "set_checkins_opt_in", AsyncMock())

    await onboarding_module.complete_onboarding(
        payload=onboarding_module.OnboardingCompleteRequest(), db=db, current_user=user
    )

    rows = _added_ledger_rows(db)
    assert rows and all(row.consent_language == "id" for row in rows)
    assert all(row.granted is False for row in rows)


@pytest.mark.asyncio
async def test_complete_rejects_staff_roles() -> None:
    db = _db(None)

    with pytest.raises(HTTPException) as exc_info:
        await onboarding_module.complete_onboarding(
            payload=onboarding_module.OnboardingCompleteRequest(),
            db=db,
            current_user=_student(role="admin"),
        )

    assert exc_info.value.status_code == 403
    db.commit.assert_not_awaited()


def test_profile_overview_update_accepts_proactive_chat() -> None:
    """The bug fix: consent_proactive_chat must survive the update schema
    (previously extra='ignore' silently dropped the profile page's toggle)."""
    payload = UserProfileOverviewUpdate(consent_proactive_chat=True)

    assert payload.consent_proactive_chat is True
    dumped = payload.model_dump()
    assert dumped["consent_proactive_chat"] is True
    assert "consent_proactive_chat" in onboarding_module._ONBOARDING_CONSENT_FIELDS[1]
