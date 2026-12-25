"""Black-box contract & parity tests for repository-wide god-file decomposition."""
from __future__ import annotations

import json
import time
from pathlib import Path
from types import SimpleNamespace
from typing import Any
from unittest.mock import AsyncMock

import pytest
from fastapi import APIRouter
from fastapi.routing import APIRoute

from app.agents.shared.tools import registry
from app.core import llm, scheduler as app_scheduler
from app.core.settings import Settings
from app.domains.mental_health.routes import counselor, surveys
from app import main as app_main
from app.routes import admin as admin_routes

FIXTURE_PATH = Path(__file__).parent / "fixtures" / "route_inventory_baseline.json"

EXPECTED_TOOL_NAMES = {
    "book_appointment",
    "cancel_appointment",
    "check_risk_level",
    "create_intervention_plan",
    "general_query",
    "get_achievement_badges",
    "get_active_quests",
    "get_active_safety_cases",
    "get_activity_streak",
    "get_appointment_history",
    "get_available_cbt_modules",
    "get_available_counselors",
    "get_case_details",
    "get_completed_quests",
    "get_conversation_history",
    "get_conversation_stats",
    "get_conversation_summary",
    "get_crisis_resources",
    "get_escalation_protocol",
    "get_intervention_plan_details",
    "get_intervention_plan_progress",
    "get_journal_entries",
    "get_mental_health_resources",
    "get_my_assigned_cases",
    "get_quest_progress",
    "get_risk_assessment_history",
    "get_user_appointments",
    "get_user_cases",
    "get_user_consent_status",
    "get_user_intervention_plan_progress",
    "get_user_mental_health_summary",
    "get_user_preferences",
    "get_user_profile",
    "reschedule_appointment",
    "run_case_management_agent",
    "run_insights_agent",
    "run_safety_triage_agent",
    "run_therapeutic_coach_agent",
    "search_conversations",
    "suggest_appointment_times",
    "trigger_conversation_analysis",
    "update_user_profile",
}


def _collect_app_routes() -> list[tuple[str, tuple[str, ...]]]:
    return sorted(
        (
            r.path,
            tuple(sorted(m for m in (r.methods or set()) if m not in {"HEAD", "OPTIONS"})),
        )
        for r in app_main.app.routes
        if isinstance(r, APIRoute)
    )


def test_fastapi_route_inventory_matches_baseline() -> None:
    baseline_raw: list[list[Any]] = json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))
    baseline = [(path, tuple(methods)) for path, methods in baseline_raw]
    actual = _collect_app_routes()

    baseline_non_testing = [item for item in baseline if not item[0].startswith("/api/v1/admin/testing")]
    actual_non_testing = [item for item in actual if not item[0].startswith("/api/v1/admin/testing")]
    assert actual_non_testing == baseline_non_testing

    if getattr(admin_routes, "testing_router", None) is not None:
        assert actual == baseline


def test_main_module_exports_preserved() -> None:
    required = (
        "app",
        "get_redis_client",
        "health_check",
        "redis_health_check",
        "frontend_health_check",
        "custom_openapi",
        "cors_test",
        "root",
        "db_health_check",
    )
    for attr in required:
        assert hasattr(app_main, attr), f"app.main missing export: {attr}"


def test_core_llm_exports_and_mutable_state_sync(monkeypatch: pytest.MonkeyPatch) -> None:
    required_attrs = (
        "generate_openrouter_response",
        "generate_gemini_response_with_fallback",
        "generate_zai_direct_response",
        "stream_gemini_response",
        "stream_gemini_response_with_fallback",
        "generate_gemini_response",
        "generate_response",
        "embed_texts",
        "get_gemini_client",
        "select_gemini_model",
        "GeminiResourceExhaustedError",
        "_ACTIVE_CHAT_MODEL",
        "GEMINI_AUTO_MODEL_ALIAS",
        "OPENROUTER_ZAI_MODEL",
        "DEFAULT_GEMINI_MODEL",
        "GEMINI_LITE_MODEL",
        "GEMINI_PRO_MODEL",
        "GEMINI_FLASH_MODEL",
        "GEMMA_4_31B_MODEL",
        "GEMMA_4_26B_MODEL",
        "GEMINI_BACKSTOP_MODEL",
        "GEMINI_FALLBACK_CHAIN",
        "GEMINI_API_KEYS",
        "_gemini_key_cooldowns",
        "get_gemini_circuit_breaker_status",
        "get_active_chat_model",
        "get_active_chat_provider",
        "set_active_chat_model",
        "get_supported_chat_models",
        "default_active_chat_model",
        "gemini_tracker",
        "is_zai_model_name",
    )
    for attr in required_attrs:
        assert hasattr(llm, attr), f"app.core.llm missing export: {attr}"

    assert isinstance(llm._gemini_key_cooldowns, dict)

    # Verify _ACTIVE_CHAT_MODEL and get_active_chat_model stay in sync in both directions
    original_model = llm._ACTIVE_CHAT_MODEL
    try:
        monkeypatch.setattr(llm, "_ACTIVE_CHAT_MODEL", "z-ai/glm-4.7")
        assert llm.get_active_chat_model() == "z-ai/glm-4.7"

        updated = llm.set_active_chat_model("gemini:auto")
        assert updated == llm.GEMINI_AUTO_MODEL_ALIAS
        assert llm._ACTIVE_CHAT_MODEL == llm.GEMINI_AUTO_MODEL_ALIAS
        assert llm.get_active_chat_model() == llm.GEMINI_AUTO_MODEL_ALIAS
    finally:
        llm.set_active_chat_model(original_model)


def test_surveys_dual_router_contract() -> None:
    assert isinstance(surveys.router, APIRouter)
    assert isinstance(surveys.user_router, APIRouter)
    assert len(surveys.router.routes) == 9
    assert len(surveys.user_router.routes) == 2


def test_counselor_router_and_exports_contract() -> None:
    assert isinstance(counselor.router, APIRouter)
    assert len(counselor.router.routes) >= 35
    assert isinstance(getattr(counselor, "_counselor_email_router", None), APIRouter)
    for attr in (
        "require_counselor",
        "get_counselor_profile",
        "update_counselor_appointment_status",
        "CounselorCaseStatusUpdate",
        "get_my_case_stats",
        "get_my_cases",
        "update_my_case_status",
    ):
        assert hasattr(counselor, attr), f"counselor router module missing: {attr}"


def test_admin_subrouters_remain_registered() -> None:
    assert isinstance(admin_routes.router, APIRouter)
    expected_submodules = (
        "appointments",
        "content_resources",
        "conversations",
        "flags",
        "profile",
        "system",
        "counselors",
        "users",
        "quests",
        "database",
        "screening",
        "badges",
        "api_keys",
        "autopilot",
        "contracts",
        "attestations",
        "agent_decisions",
        "scheduler",
    )
    for name in expected_submodules:
        submod = getattr(admin_routes, name, None)
        assert submod is not None, f"app.routes.admin missing submodule {name}"
        assert isinstance(getattr(submod, "router", None), APIRouter), f"{name}.router is not APIRouter"


def test_agent_tool_registry_parity() -> None:
    names = set(registry.get_tool_names())
    assert len(names) == 42
    assert names == EXPECTED_TOOL_NAMES


def test_no_feature_disable_flags_for_core_subsystems() -> None:
    forbidden_substrings = (
        "disable_web3",
        "enable_web3",
        "disable_badges",
        "disable_carequest",
        "enable_carequest",
        "disable_phaser",
        "disable_admin_db",
        "enable_admin_db_viewer",
        "disable_autopilot",
    )
    field_names = {name.lower() for name in Settings.model_fields}
    for name in field_names:
        for forbidden in forbidden_substrings:
            assert forbidden not in name, f"Unexpected subsystem gating flag in Settings: {name}"


def test_core_llm_key_cooldowns_monkeypatch_rebind_sync(monkeypatch: pytest.MonkeyPatch) -> None:
    """Regression test: replacing llm._gemini_key_cooldowns via monkeypatch must affect key selection."""
    monkeypatch.setattr(llm, "GEMINI_API_KEYS", ["key-zero-abcd", "key-one-efgh"])
    monkeypatch.setattr(llm, "_gemini_key_cooldowns", {0: time.monotonic() + 120.0})

    chosen_idx = llm._select_gemini_key_index(force_rotate=False)
    assert chosen_idx == 1


@pytest.mark.asyncio
async def test_scheduler_with_distributed_lock_honors_acquire_lock_monkeypatch(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Regression test: scheduler._with_distributed_lock must resolve _acquire_job_lock via package namespace."""
    acquire_mock = AsyncMock(return_value=False)
    monkeypatch.setattr(app_scheduler, "_acquire_job_lock", acquire_mock)

    executed = False

    @app_scheduler._with_distributed_lock("contract_probe_job")
    async def _probe_job() -> None:
        nonlocal executed
        executed = True

    await _probe_job()
    acquire_mock.assert_awaited_once()
    assert executed is False


@pytest.mark.asyncio
async def test_decomposed_package_monkeypatch_invariants(monkeypatch: pytest.MonkeyPatch) -> None:
    """Regression test: key decomposed packages resolve patched collaborators dynamically."""
    # app.main -> app.routes.health dynamic get_redis_client lookup
    monkeypatch.setattr(
        app_main,
        "get_redis_client",
        AsyncMock(return_value=SimpleNamespace(ping=AsyncMock(return_value=True))),
    )
    assert await app_main.redis_health_check() == {"status": "healthy", "redis_status": "connected"}

    # app.core.scheduler -> start_scheduler resolves package-level scheduler & jobs
    added_jobs: list[tuple[str | None, Any]] = []
    fake_sched = SimpleNamespace(
        running=False,
        add_job=lambda fn, **kw: added_jobs.append((kw.get("id"), fn)),
        start=lambda: None,
    )
    sentinel_checkin = AsyncMock()
    monkeypatch.setattr(app_scheduler, "scheduler", fake_sched)
    monkeypatch.setattr(app_scheduler, "_with_distributed_lock", lambda _jid, **_k: (lambda fn: fn))
    monkeypatch.setattr(app_scheduler, "send_proactive_checkins", sentinel_checkin)
    app_scheduler.start_scheduler()
    assert [fn for jid, fn in added_jobs if jid == app_scheduler.CHECKIN_JOB_ID] == [sentinel_checkin]
