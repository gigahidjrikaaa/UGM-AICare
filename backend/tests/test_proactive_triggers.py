"""Proactive trigger pack tests: no-activity nudge predicate + scan,
quests-ready ping, and the durable screening follow-up delivery guardrails."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi import HTTPException  # noqa: F401 (parity with other suites)

from app.services import proactive_triggers_service as pts
from app.models.proactive_message import ProactiveMessageSource, ProactiveMessageStatus

UTC = timezone.utc


def _user(**overrides) -> SimpleNamespace:
    base = SimpleNamespace(
        id=7,
        role="user",
        is_active=True,
        consent_proactive_chat=True,
        preferences=None,
        profile=None,
        last_activity_date=None,
    )
    for key, value in overrides.items():
        setattr(base, key, value)
    return base


def _scan_db(users: list) -> MagicMock:
    db = MagicMock()
    db.execute = AsyncMock(
        return_value=SimpleNamespace(scalars=lambda: SimpleNamespace(all=lambda: users))
    )
    db.commit = AsyncMock()
    db.rollback = AsyncMock()
    db.add = MagicMock()
    return db


# ----------------------------------------
# should_send_no_activity_nudge (pure)
# ----------------------------------------


def test_nudge_window_boundaries() -> None:
    now = datetime(2026, 11, 12, 9, 0, 0, tzinfo=UTC)

    cases = {
        6: False,   # too recent
        7: True,    # exactly at the floor
        15: True,   # comfortably inside
        30: True,   # exactly at the ceiling
        31: False,  # gone too long
    }
    for days, expected in cases.items():
        assert (
            pts.should_send_no_activity_nudge(
                last_activity=now - timedelta(days=days),
                now=now,
                recent_nudge=False,
                recent_proactive=False,
            )
            is expected,
            f"{days} days quiet should be {expected}",
        )


def test_nudge_blocked_by_cooldowns_or_missing_activity() -> None:
    now = datetime(2026, 11, 12, 9, 0, 0, tzinfo=UTC)
    last = now - timedelta(days=10)

    assert pts.should_send_no_activity_nudge(
        last_activity=None, now=now, recent_nudge=False, recent_proactive=False
    ) is False
    assert pts.should_send_no_activity_nudge(
        last_activity=last, now=now, recent_nudge=True, recent_proactive=False
    ) is False
    assert pts.should_send_no_activity_nudge(
        last_activity=last, now=now, recent_nudge=False, recent_proactive=True
    ) is False


def test_quests_ready_predicate() -> None:
    assert pts.should_send_quests_ready(
        quest_engaged=True, recent_ping=False, recent_proactive=False
    ) is True
    assert pts.should_send_quests_ready(
        quest_engaged=False, recent_ping=False, recent_proactive=False
    ) is False
    assert pts.should_send_quests_ready(
        quest_engaged=True, recent_ping=True, recent_proactive=False
    ) is False
    assert pts.should_send_quests_ready(
        quest_engaged=True, recent_ping=False, recent_proactive=True
    ) is False


# ----------------------------------------
# run_proactive_trigger_scan
# ----------------------------------------


@pytest.mark.asyncio
async def test_scan_sends_nudge_only_for_quiet_user(monkeypatch: pytest.MonkeyPatch) -> None:
    """8 days inactive (nudge fires), never played quests (no ping)."""
    now = datetime.now(UTC)
    user = _user()
    db = _scan_db([user])

    monkeypatch.setattr(pts, "_user_in_quiet_hours", AsyncMock(return_value=False))
    monkeypatch.setattr(pts, "_has_recent_proactive", AsyncMock(return_value=False))
    monkeypatch.setattr(pts, "_has_recent_source", AsyncMock(return_value=False))
    monkeypatch.setattr(
        pts, "_last_activity", AsyncMock(return_value=now - timedelta(days=8))
    )
    monkeypatch.setattr(pts, "_last_chat_timestamp", AsyncMock(return_value=None))
    monkeypatch.setattr(pts, "_quest_engaged_recently", AsyncMock(return_value=False))
    deliver = AsyncMock(return_value=SimpleNamespace(id="pm-1"))
    monkeypatch.setattr(pts, "_deliver", deliver)

    summary = await pts.run_proactive_trigger_scan(db, now=now)

    assert summary["users_checked"] == 1
    assert summary["nudges_sent"] == 1
    assert summary["quests_pings_sent"] == 0
    assert deliver.await_args_list[0].kwargs["source"] == ProactiveMessageSource.no_activity_nudge
    db.commit.assert_awaited_once()


@pytest.mark.asyncio
async def test_scan_sends_quests_ping_for_recently_active_player(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """2 days inactive (no nudge) but quest-engaged → quests-ready ping only."""
    now = datetime.now(UTC)
    db = _scan_db([_user()])

    monkeypatch.setattr(pts, "_user_in_quiet_hours", AsyncMock(return_value=False))
    monkeypatch.setattr(pts, "_has_recent_proactive", AsyncMock(return_value=False))
    monkeypatch.setattr(pts, "_has_recent_source", AsyncMock(return_value=False))
    monkeypatch.setattr(
        pts, "_last_activity", AsyncMock(return_value=now - timedelta(days=2))
    )
    monkeypatch.setattr(pts, "_last_chat_timestamp", AsyncMock(return_value=None))
    monkeypatch.setattr(pts, "_quest_engaged_recently", AsyncMock(return_value=True))
    deliver = AsyncMock(return_value=SimpleNamespace(id="pm-2"))
    monkeypatch.setattr(pts, "_deliver", deliver)

    summary = await pts.run_proactive_trigger_scan(db, now=now)

    assert summary["nudges_sent"] == 0
    assert summary["quests_pings_sent"] == 1
    assert deliver.await_args_list[0].kwargs["source"] == ProactiveMessageSource.quests_ready


@pytest.mark.asyncio
async def test_scan_skips_recently_active_user(monkeypatch: pytest.MonkeyPatch) -> None:
    now = datetime.now(UTC)
    db = _scan_db([_user()])

    monkeypatch.setattr(pts, "_user_in_quiet_hours", AsyncMock(return_value=False))
    monkeypatch.setattr(pts, "_has_recent_proactive", AsyncMock(return_value=False))
    monkeypatch.setattr(pts, "_has_recent_source", AsyncMock(return_value=False))
    monkeypatch.setattr(
        pts, "_last_activity", AsyncMock(return_value=now - timedelta(days=2))
    )
    monkeypatch.setattr(pts, "_last_chat_timestamp", AsyncMock(return_value=None))
    monkeypatch.setattr(pts, "_quest_engaged_recently", AsyncMock(return_value=False))
    deliver = AsyncMock()
    monkeypatch.setattr(pts, "_deliver", deliver)

    summary = await pts.run_proactive_trigger_scan(db, now=now)

    assert summary["nudges_sent"] == 0
    assert summary["quests_pings_sent"] == 0
    deliver.assert_not_awaited()


@pytest.mark.asyncio
async def test_scan_nudge_consumes_global_cap_for_quests(monkeypatch: pytest.MonkeyPatch) -> None:
    """The 48h cap is source-agnostic: a nudge just sent blocks the quests ping."""
    now = datetime.now(UTC)
    db = _scan_db([_user()])

    monkeypatch.setattr(pts, "_user_in_quiet_hours", AsyncMock(return_value=False))
    monkeypatch.setattr(pts, "_has_recent_proactive", AsyncMock(return_value=False))
    monkeypatch.setattr(pts, "_has_recent_source", AsyncMock(return_value=False))
    monkeypatch.setattr(
        pts, "_last_activity", AsyncMock(return_value=now - timedelta(days=8))
    )
    monkeypatch.setattr(pts, "_last_chat_timestamp", AsyncMock(return_value=None))
    monkeypatch.setattr(pts, "_quest_engaged_recently", AsyncMock(return_value=True))
    deliver = AsyncMock(return_value=SimpleNamespace(id="pm-1"))
    monkeypatch.setattr(pts, "_deliver", deliver)

    # Flip the cap to spent AFTER the nudge fires: _has_recent_proactive reads
    # a mutable flag that the patched _deliver sets on first delivery.
    cap_state = {"spent": False}

    async def cap(db, user_id, *, hours=48):
        return cap_state["spent"]

    async def deliver_proxy(db, **kwargs):
        cap_state["spent"] = True
        return await deliver(db, **kwargs)

    monkeypatch.setattr(pts, "_has_recent_proactive", cap)
    monkeypatch.setattr(pts, "_deliver", deliver_proxy)

    summary = await pts.run_proactive_trigger_scan(db, now=now)

    assert summary["nudges_sent"] == 1
    assert summary["quests_pings_sent"] == 0


@pytest.mark.asyncio
async def test_scan_respects_quiet_hours(monkeypatch: pytest.MonkeyPatch) -> None:
    db = _scan_db([_user()])
    monkeypatch.setattr(pts, "_user_in_quiet_hours", AsyncMock(return_value=True))
    deliver = AsyncMock()
    monkeypatch.setattr(pts, "_deliver", deliver)

    summary = await pts.run_proactive_trigger_scan(db)

    assert summary["skipped_quiet_hours"] == 1
    deliver.assert_not_awaited()


@pytest.mark.asyncio
async def test_scan_kill_switch(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(pts.settings, "proactive_triggers_enabled", False)
    db = _scan_db([])

    summary = await pts.run_proactive_trigger_scan(db)

    assert summary == {"skipped": "disabled"}
    db.execute.assert_not_awaited()


# ----------------------------------------
# deliver_screening_followup (worker handler)
# ----------------------------------------


def _followup_db(*scalar_results) -> MagicMock:
    results = iter(
        SimpleNamespace(scalar_one_or_none=lambda r=r: r) for r in scalar_results
    )
    db = MagicMock()
    db.execute = AsyncMock(side_effect=lambda _stmt: next(results))
    db.commit = AsyncMock()
    db.rollback = AsyncMock()
    return db


def _action(**payload_overrides) -> SimpleNamespace:
    payload = {
        "user_id": 7,
        "submission_id": 42,
        "instrument": "PHQ-9",
    }
    payload.update(payload_overrides)
    created = datetime.now(UTC) - timedelta(days=3)
    return SimpleNamespace(payload_json=payload, created_at=created)


@pytest.mark.asyncio
async def test_followup_skips_when_user_missing() -> None:
    db = _followup_db(None)  # user lookup → None

    result = await pts.deliver_screening_followup(db, _action())

    assert result == {"skipped": "user_not_found"}
    db.commit.assert_not_awaited()


@pytest.mark.asyncio
async def test_followup_skips_without_consent(monkeypatch: pytest.MonkeyPatch) -> None:
    db = _followup_db(_user(consent_proactive_chat=False))
    monkeypatch.setattr(pts, "_has_recent_proactive", AsyncMock(return_value=False))
    monkeypatch.setattr(pts, "_has_recent_source", AsyncMock(return_value=False))
    monkeypatch.setattr(pts, "_deliver", AsyncMock())

    result = await pts.deliver_screening_followup(db, _action())

    assert result == {"skipped": "consent_not_granted"}
    db.commit.assert_not_awaited()


@pytest.mark.asyncio
async def test_followup_skips_on_48h_cap(monkeypatch: pytest.MonkeyPatch) -> None:
    db = _followup_db(_user())
    monkeypatch.setattr(pts, "_has_recent_proactive", AsyncMock(return_value=True))
    monkeypatch.setattr(pts, "_has_recent_source", AsyncMock(return_value=False))
    monkeypatch.setattr(pts, "_deliver", AsyncMock())

    result = await pts.deliver_screening_followup(db, _action())

    assert result == {"skipped": "frequency_cap_proactive"}


@pytest.mark.asyncio
async def test_followup_skips_when_newer_submission_exists(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # 1st execute: user; 2nd execute: newer-submission check → found.
    db = _followup_db(_user(), SimpleNamespace(scalar_one_or_none=lambda: 999))
    monkeypatch.setattr(pts, "_has_recent_proactive", AsyncMock(return_value=False))
    monkeypatch.setattr(pts, "_has_recent_source", AsyncMock(return_value=False))
    monkeypatch.setattr(pts, "_deliver", AsyncMock())

    result = await pts.deliver_screening_followup(db, _action())

    assert result == {"skipped": "newer_submission_exists"}
    db.commit.assert_not_awaited()


@pytest.mark.asyncio
async def test_followup_delivers_message(monkeypatch: pytest.MonkeyPatch) -> None:
    db = _followup_db(_user(), None)  # user lookup, then no newer submission
    monkeypatch.setattr(pts, "_has_recent_proactive", AsyncMock(return_value=False))
    monkeypatch.setattr(pts, "_has_recent_source", AsyncMock(return_value=False))
    deliver = AsyncMock(return_value=SimpleNamespace(id="pm-9"))
    monkeypatch.setattr(pts, "_deliver", deliver)

    result = await pts.deliver_screening_followup(db, _action())

    assert result["delivered"] is True
    assert result["proactive_message_id"] == "pm-9"
    kwargs = deliver.await_args.kwargs
    assert kwargs["source"] == ProactiveMessageSource.screening_followup
    assert "PHQ-9" in kwargs["content"]
    assert kwargs["source_entity_id"] == 42
    db.commit.assert_awaited_once()


@pytest.mark.asyncio
async def test_followup_no_user_id_skip() -> None:
    db = _followup_db()

    result = await pts.deliver_screening_followup(db, _action(user_id=0))

    assert result == {"skipped": "no_user_id"}


# ----------------------------------------
# schedule_screening_followup (enqueue shape)
# ----------------------------------------


@pytest.mark.asyncio
async def test_schedule_enqueues_durable_action(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    captured: dict = {}

    async def fake_enqueue(db, **kwargs):
        captured.update(kwargs)
        return SimpleNamespace(id="action-1")

    monkeypatch.setattr(
        "app.domains.mental_health.services.autopilot_action_service.enqueue_action",
        fake_enqueue,
    )
    db = MagicMock()
    db.execute = AsyncMock(return_value=SimpleNamespace(scalar_one_or_none=lambda: None))

    action = await pts.schedule_screening_followup(
        db, user_id=7, submission_id=42, instrument="PHQ-9"
    )

    assert action is not None
    from app.domains.mental_health.models.autopilot_actions import AutopilotActionType

    assert captured["action_type"] == AutopilotActionType.screening_followup
    assert captured["risk_level"] == "low"
    assert captured["commit"] is False
    assert captured["payload_json"] == {
        "user_id": 7,
        "submission_id": 42,
        "instrument": "PHQ-9",
    }
    # The quiet-hours-adjusted due time rides on the action row (worker claims
    # only actions whose next_retry_at has passed).
    assert action.next_retry_at is not None
    from app.domains.mental_health.services.autopilot_action_service import (
        build_idempotency_key,
    )

    assert captured["idempotency_key"] == build_idempotency_key("screening_followup:7:42")


# ----------------------------------------
# Policy engine allows the new action type
# ----------------------------------------


def test_policy_allows_screening_followup() -> None:
    from app.domains.mental_health.models.autopilot_actions import AutopilotActionType
    from app.domains.mental_health.services.autopilot_policy_engine import (
        AutopilotPolicyDecision,
        evaluate_action_policy,
    )

    result = evaluate_action_policy(
        risk_level="low", action_type=AutopilotActionType.screening_followup
    )
    assert result.decision == AutopilotPolicyDecision.allow


# ----------------------------------------
# New enum members exist (no-migration contract)
# ----------------------------------------


def test_new_source_and_action_type_values() -> None:
    assert ProactiveMessageSource.no_activity_nudge.value == "no_activity_nudge"
    assert ProactiveMessageSource.screening_followup.value == "screening_followup"
    assert ProactiveMessageSource.quests_ready.value == "quests_ready"
    assert ProactiveMessageStatus.pending.value == "pending"
