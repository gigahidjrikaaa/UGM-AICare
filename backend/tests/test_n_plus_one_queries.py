"""Regression tests proving O(1) batched query counts (no N+1 loops).

Each test exercises a fixed endpoint, tool, or service with multiple items
(typically N=5) and asserts that the number of SQL executions stays strictly
constant instead of scaling linearly with N.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from typing import Any, Callable, List, Sequence
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

import pytest


class _FakeResult:
    """Minimal SQLAlchemy Result shim supporting scalars/all/one/scalar."""

    def __init__(
        self,
        *,
        rows: Sequence[Any] | None = None,
        scalar_value: Any = None,
    ) -> None:
        self._rows = list(rows or [])
        self._scalar = scalar_value

    def all(self) -> List[Any]:
        return list(self._rows)

    def fetchall(self) -> List[Any]:
        return list(self._rows)

    def scalars(self) -> SimpleNamespace:
        return SimpleNamespace(
            all=lambda: list(self._rows),
            first=lambda: self._rows[0] if self._rows else None,
            unique=lambda: list(self._rows),
        )

    def scalar(self) -> Any:
        return self._scalar

    def scalar_one(self) -> Any:
        return self._scalar

    def scalar_one_or_none(self) -> Any:
        return self._scalar

    def one(self) -> Any:
        return self._rows[0]


class _CountingAsyncDB:
    """AsyncSession test double that records execute/scalar/refresh counts."""

    def __init__(self, handler: Callable[[Any, int], _FakeResult] | Sequence[_FakeResult]) -> None:
        self._handler = handler
        self.execute_calls: List[Any] = []
        self.scalar_calls: List[Any] = []
        self.refresh_calls: List[Any] = []
        self.added: List[Any] = []
        self.deleted: List[Any] = []
        self.commits = 0
        self.flushes = 0

    async def execute(self, stmt: Any, *args: Any, **kwargs: Any) -> _FakeResult:
        idx = len(self.execute_calls)
        self.execute_calls.append(stmt)
        if callable(self._handler):
            return self._handler(stmt, idx)
        return self._handler[idx] if idx < len(self._handler) else _FakeResult()

    async def scalar(self, stmt: Any, *args: Any, **kwargs: Any) -> Any:
        self.scalar_calls.append(stmt)
        res = await self.execute(stmt)
        return res.scalar()

    async def refresh(self, obj: Any) -> None:
        self.refresh_calls.append(obj)

    def add(self, obj: Any) -> None:
        self.added.append(obj)

    def add_all(self, objs: Sequence[Any]) -> None:
        self.added.extend(objs)

    async def delete(self, obj: Any) -> None:
        self.deleted.append(obj)

    async def flush(self) -> None:
        self.flushes += 1

    async def commit(self) -> None:
        self.commits += 1

    async def rollback(self) -> None:
        return None


# ---------------------------------------------------------------------------
# Group A: Admin & Clinical HTTP Routes
# ---------------------------------------------------------------------------


@pytest.mark.unit
@pytest.mark.asyncio
async def test_list_cases_batches_counts_and_triage() -> None:
    from app.routes.admin.cases.list_queries import list_cases

    now = datetime.utcnow()
    cases = [
        SimpleNamespace(
            id=uuid4(),
            status=SimpleNamespace(value="new"),
            severity=SimpleNamespace(value="high"),
            user_hash=f"hash_{i}",
            session_id=f"sess_{i}",
            conversation_id=i + 1,
            summary_redacted=f"summary {i}",
            assigned_to=None,
            created_at=now,
            updated_at=now,
            sla_breach_at=now + timedelta(hours=2),
        )
        for i in range(5)
    ]
    triages = [
        SimpleNamespace(
            id=i + 100,
            user_id=i + 10,
            risk_score=0.5 + i * 0.05,
            severity_level="moderate",
            confidence_score=0.9,
            risk_factors=["stress"],
            created_at=now,
        )
        for i in range(5)
    ]

    db = _CountingAsyncDB(
        [
            _FakeResult(scalar_value=5),  # total count
            _FakeResult(rows=cases),  # cases page
            _FakeResult(rows=[(c.id, idx + 1) for idx, c in enumerate(cases)]),  # note counts
            _FakeResult(rows=[(c.id, idx + 2) for idx, c in enumerate(cases)]),  # assignment counts
            _FakeResult(rows=[(f"sess_{i}", i + 10) for i in range(5)]),  # session -> user_id
            _FakeResult(rows=triages),  # latest triage per user_id
        ]
    )

    resp = await list_cases(
        status=None,
        severity=None,
        assigned_to=None,
        unassigned=None,
        sla_breached=None,
        search=None,
        page=1,
        page_size=20,
        sort_by="created_at",
        sort_order="desc",
        db=db,
        admin_user=SimpleNamespace(id=1),
    )

    assert len(db.execute_calls) == 6  # O(1), not 2 + 4*5 = 22
    assert len(resp.cases) == 5
    assert resp.cases[2].notes_count == 3
    assert resp.cases[2].assignments_count == 4
    assert resp.cases[2].latest_triage is not None
    assert resp.cases[2].latest_triage.id == 102


@pytest.mark.unit
@pytest.mark.asyncio
async def test_list_screening_profiles_batches_users() -> None:
    from app.routes.admin.screening import list_screening_profiles

    now = datetime.now(timezone.utc)
    profiles = [
        SimpleNamespace(
            user_id=i + 1,
            overall_risk="moderate",
            requires_attention=True,
            profile_data={"dimension_scores": {}, "primary_concerns": [], "protective_factors": []},
            total_messages_analyzed=10,
            total_sessions_analyzed=2,
            last_intervention_at=None,
            created_at=now,
            updated_at=now,
        )
        for i in range(5)
    ]
    users = [SimpleNamespace(id=i + 1, name=f"User {i+1}", email=f"u{i+1}@ugm.ac.id") for i in range(5)]

    db = _CountingAsyncDB(
        [
            _FakeResult(scalar_value=5),  # total count
            _FakeResult(rows=profiles),  # profiles page
            _FakeResult(rows=users),  # single batched User fetch
        ]
    )

    resp = await list_screening_profiles(
        page=1,
        limit=25,
        risk_level=None,
        requires_attention=None,
        db=db,
        admin_user=SimpleNamespace(id=1),
    )

    assert len(db.execute_calls) == 3  # O(1), not 2 + 5
    assert [p.user_email for p in resp.profiles] == [f"u{i+1}@ugm.ac.id" for i in range(5)]


@pytest.mark.unit
@pytest.mark.asyncio
async def test_get_survey_responses_and_analytics_batch_answers() -> None:
    from app.domains.mental_health.routes.surveys.admin_responses import (
        get_survey_analytics,
        get_survey_responses,
    )

    now = datetime.now(timezone.utc)
    responses = [SimpleNamespace(id=i + 1, user_id=i + 10, created_at=now) for i in range(5)]
    answer_rows = [
        SimpleNamespace(response_id=i + 1, id=i + 100, question_text="Q1", answer_text=f"A{i+1}")
        for i in range(5)
    ]
    db_resp = _CountingAsyncDB(
        [
            _FakeResult(rows=responses),
            _FakeResult(rows=answer_rows),
        ]
    )
    out = await get_survey_responses(survey_id=1, db=db_resp)
    assert len(db_resp.execute_calls) == 2
    assert len(out) == 5
    assert out[4].answers[0].answer_text == "A5"

    questions = [
        SimpleNamespace(id=i + 1, question_text=f"Q{i+1}", question_type="rating")
        for i in range(5)
    ]
    db_analytics = _CountingAsyncDB(
        [
            _FakeResult(scalar_value=5),
            _FakeResult(rows=questions),
            _FakeResult(rows=[(1, "4"), (1, "5"), (3, "2")]),
        ]
    )
    analytics = await get_survey_analytics(survey_id=1, db=db_analytics)
    assert len(db_analytics.execute_calls) == 3  # O(1), not 2 + 5
    assert analytics["questions"][0]["average"] == 4.5
    assert analytics["questions"][2]["average"] == 2.0


@pytest.mark.unit
@pytest.mark.asyncio
async def test_get_my_appointment_stats_single_query() -> None:
    from app.domains.mental_health.routes.appointments.queries import get_my_appointment_stats

    row = SimpleNamespace(total=8, completed=3, cancelled=1, moved=1, no_show=1, upcoming=2)
    db = _CountingAsyncDB([_FakeResult(rows=[row])])

    stats = await get_my_appointment_stats(
        current_user=SimpleNamespace(id=42),
        db=db,
    )

    assert len(db.execute_calls) == 1  # collapsed from 7 queries
    assert stats.total_appointments == 8
    assert stats.upcoming_count == 2
    assert stats.completed_count == 3


@pytest.mark.unit
@pytest.mark.asyncio
async def test_bulk_close_flags_uses_batch_select_instead_of_refresh_loop() -> None:
    from app.routes.admin.flags import bulk_close_flags

    flags = [SimpleNamespace(id=i + 1, status="open", updated_at=None) for i in range(5)]
    db = _CountingAsyncDB([_FakeResult(rows=flags), _FakeResult(rows=list(reversed(flags)))])

    out = await bulk_close_flags(
        data=SimpleNamespace(ids=[1, 2, 3, 4, 5], status="resolved"),
        db=db,
        admin_user=SimpleNamespace(id=1),
    )

    assert len(db.refresh_calls) == 0
    assert len(db.execute_calls) == 2
    assert [f.id for f in out] == [1, 2, 3, 4, 5]


# ---------------------------------------------------------------------------
# Group B: Peer Support & Counselor Messaging
# ---------------------------------------------------------------------------


@pytest.mark.unit
@pytest.mark.asyncio
async def test_list_circles_and_counselor_threads_batch_lookups() -> None:
    from app.domains.mental_health.routes.peer.circles import list_circles
    from app.domains.mental_health.routes.peer_messaging import (
        get_counselor_inbox_unread,
        list_my_counselor_threads,
    )

    circles = [
        SimpleNamespace(id=i + 1, name=f"Circle {i+1}", description="", is_active=True)
        for i in range(5)
    ]
    db_circles = _CountingAsyncDB(
        [
            _FakeResult(rows=circles),
            _FakeResult(rows=[(1, 99), (1, 100), (3, 99)]),
        ]
    )
    circle_out = await list_circles(current_user=SimpleNamespace(id=99), db=db_circles)
    assert len(db_circles.execute_calls) == 2  # O(1), not 1 + 5
    assert circle_out[0].member_count == 2
    assert circle_out[0].is_member is True
    assert circle_out[1].member_count == 0

    now = datetime.now(timezone.utc)
    threads = [
        SimpleNamespace(
            id=i + 1,
            student_id=99,
            counselor_id=i + 10,
            status="active",
            subject=f"S{i}",
            created_at=now,
            last_message_at=now,
            student_read_at=None,
            staff_read_at=None,
        )
        for i in range(5)
    ]
    counselors = [SimpleNamespace(id=i + 10, name=f"Dr. {i}") for i in range(5)]
    db_threads = _CountingAsyncDB(
        [
            _FakeResult(rows=threads),  # list_counselor_threads_for_student
            _FakeResult(rows=counselors),  # batched Counselor lookup
            _FakeResult(rows=[(1, 2), (4, 3)]),  # batched unread counts
        ]
    )
    resp = await list_my_counselor_threads(current_user=SimpleNamespace(id=99), db=db_threads)
    assert len(db_threads.execute_calls) == 3  # O(1), not 1 + 2*5
    assert resp.threads[0].unread_for_me == 2
    assert resp.threads[3].unread_for_me == 3
    assert resp.threads[1].counselor_name == "Dr. 1"

    pairings = [
        SimpleNamespace(
            id=i + 1,
            student_id=100 + i,
            status="active",
            student_read_at=None,
            staff_read_at=None,
        )
        for i in range(5)
    ]
    db_unread = _CountingAsyncDB(
        [
            _FakeResult(scalar_value=SimpleNamespace(id=77)),  # counselor profile
            _FakeResult(rows=threads),  # counseling threads
            _FakeResult(rows=[(1, 1), (2, 4)]),  # batched counseling unreads
            _FakeResult(rows=pairings),  # pairings
            _FakeResult(rows=[(1, 2), (5, 3)]),  # batched pairing unreads
        ]
    )
    unread = await get_counselor_inbox_unread(
        current_user=SimpleNamespace(id=7, role="counselor"),
        db=db_unread,
    )
    assert len(db_unread.execute_calls) == 5  # O(1), not 3 + 5 + 5
    assert unread.counseling == 5
    assert unread.pairing == 5


@pytest.mark.unit
@pytest.mark.asyncio
async def test_select_counselor_for_thread_single_workload_query() -> None:
    from app.domains.mental_health.services.peer_support_service.counselor_threads import (
        select_counselor_for_thread,
    )

    db = _CountingAsyncDB(
        [
            _FakeResult(rows=[1, 2, 3, 4, 5]),  # candidate IDs
            _FakeResult(rows=[("1", 4), ("2", 3), ("4", 2), ("5", 1)]),  # #3 has 0 open cases
        ]
    )
    picked = await select_counselor_for_thread(db)
    assert len(db.execute_calls) == 2  # O(1), not 1 + 5
    assert picked == 3


# ---------------------------------------------------------------------------
# Group C: AI Agent Tools
# ---------------------------------------------------------------------------


@pytest.mark.unit
@pytest.mark.asyncio
async def test_agent_tools_batch_queries() -> None:
    from app.agents.shared.tools.intervention_tools import get_available_cbt_modules
    from app.agents.shared.tools.progress_tools.interventions import get_intervention_plan_progress
    from app.agents.shared.tools.scheduling_tools.appointment_queries import get_user_appointments

    now = datetime.now(timezone.utc)

    plans = [
        SimpleNamespace(
            id=i + 1,
            plan_title=f"Plan {i+1}",
            plan_data={"plan_type": "cbt", "plan_steps": ["a", "b", "c", "d"]},
            total_steps=4,
            status="active",
            created_at=now,
            updated_at=now,
        )
        for i in range(5)
    ]
    db_plans = _CountingAsyncDB(
        [
            _FakeResult(rows=plans),
            _FakeResult(rows=[(1, 2), (3, 4)]),
        ]
    )
    plan_out = await get_intervention_plan_progress(db=db_plans, user_id=7)
    assert len(db_plans.execute_calls) == 2
    assert plan_out["plans"][0]["progress_percentage"] == 50.0
    assert plan_out["plans"][2]["progress_percentage"] == 100.0
    assert plan_out["plans"][1]["completed_steps"] == 0

    appts = [
        SimpleNamespace(
            id=i + 1,
            counselor_id=i + 10,
            appointment_datetime=now,
            status="scheduled",
            notes="",
        )
        for i in range(5)
    ]
    db_appts = _CountingAsyncDB(
        [
            _FakeResult(rows=appts),
            _FakeResult(rows=[SimpleNamespace(id=i + 10, name=f"Counselor {i}") for i in range(5)]),
        ]
    )
    appt_out = await get_user_appointments(db=db_appts, user_id=7)
    assert len(db_appts.execute_calls) == 2
    assert appt_out["appointments"][4]["counselor_name"] == "Counselor 4"

    modules = [
        SimpleNamespace(
            id=i + 1,
            name=f"Mod {i}",
            description="",
            category="cbt",
            difficulty_level="easy",
            estimated_duration_minutes=10,
            is_active=True,
        )
        for i in range(5)
    ]
    db_mods = _CountingAsyncDB(
        [
            _FakeResult(rows=modules),
            _FakeResult(rows=[(1, 3), (5, 7)]),
        ]
    )
    mod_out = await get_available_cbt_modules(db=db_mods)
    assert len(db_mods.execute_calls) == 2
    assert mod_out["modules"][0]["total_steps"] == 3
    assert mod_out["modules"][4]["total_steps"] == 7


# ---------------------------------------------------------------------------
# Group D: Services & Schedulers
# ---------------------------------------------------------------------------


@pytest.mark.unit
@pytest.mark.asyncio
async def test_services_and_schedulers_use_constant_queries() -> None:
    from app.domains.mental_health.services.campaign_trigger_evaluator import TriggerEvaluator
    from app.services.alert_service import AlertService
    from app.services.intervention_outcome_service import measure_open_assignments_for_user
    from app.services.proactive_triggers_service import run_proactive_trigger_scan
    from app.services.self_report_checkin_service import run_weekly_self_report_checkins

    now = datetime.now(timezone.utc)

    # 1. Proactive trigger scan (unpatched batch path)
    users = [
        SimpleNamespace(
            id=i + 1,
            preferences=None,
            profile=None,
            last_activity_date=(now - timedelta(days=10)).date(),
        )
        for i in range(5)
    ]
    db_proactive = _CountingAsyncDB(
        [
            _FakeResult(rows=users),  # users
            _FakeResult(rows=[]),  # recent proactive
            _FakeResult(rows=[]),  # recent nudge
            _FakeResult(rows=[]),  # recent quests
            _FakeResult(rows=[]),  # last chat timestamps
            _FakeResult(rows=[]),  # quest engaged
        ]
    )
    summary = await run_proactive_trigger_scan(db_proactive, now=now)
    assert len(db_proactive.execute_calls) == 6  # O(1) even for 5 users
    assert summary["nudges_sent"] == 5

    # 2. Weekly self-report check-ins
    db_sr = _CountingAsyncDB(
        [
            _FakeResult(rows=[SimpleNamespace(id=i + 1) for i in range(5)]),
            _FakeResult(rows=[1, 2]),  # recently prompted
            _FakeResult(rows=[3]),  # recently self-reported
        ]
    )
    sr_summary = await run_weekly_self_report_checkins(db_sr, now=now)
    assert len(db_sr.execute_calls) == 3  # O(1), not 1 + 2*5
    assert sr_summary == {"eligible": 5, "sent": 2, "skipped": 3}

    # 3. Intervention outcome measurement
    assignments = [
        SimpleNamespace(
            id=i + 1,
            user_id=7,
            intervention_key=f"k{i}",
            target_dimensions=["anxiety"],
            baseline_scores={"anxiety": {"net": 0.7}},
            assigned_at=now - timedelta(days=5),
            measure_after=now - timedelta(days=4),
            status="assigned",
            unmeasured_reason=None,
            post_scores=None,
            outcome=None,
            outcome_label=None,
            measured_at=None,
        )
        for i in range(5)
    ]
    samples = [
        SimpleNamespace(
            dimension="anxiety",
            current_score=0.3,
            protective_score=0.2,
            net_score=0.2,
            created_at=now - timedelta(days=2),
        )
    ]
    db_measure = _CountingAsyncDB([_FakeResult(rows=assignments), _FakeResult(rows=samples)])
    changed = await measure_open_assignments_for_user(db_measure, user_id=7, now=now)
    assert len(db_measure.execute_calls) == 2  # O(1), not 1 + 5*D
    assert changed == 5
    assert all(a.outcome_label == "improved" for a in assignments)

    # 4. AlertService bulk operations
    db_alert = MagicMock()
    db_alert.execute = AsyncMock(return_value=SimpleNamespace(rowcount=5, scalar=lambda: 12))
    db_alert.commit = AsyncMock()
    svc = AlertService(db_alert)
    assert await svc.mark_multiple_as_seen([uuid4() for _ in range(5)]) == 5
    assert await svc.cleanup_expired_alerts() == 5
    assert await svc.get_unread_count() == 12
    assert db_alert.execute.await_count == 3

    # 5. Campaign TriggerEvaluator
    campaigns = [SimpleNamespace(id=uuid4()) for _ in range(5)]
    triggers = [
        SimpleNamespace(
            campaign_id=c.id,
            condition_type="scheduled",
            condition_value={},
            last_evaluated_at=None,
            last_match_at=None,
            match_count=0,
        )
        for c in campaigns
    ]
    db_triggers = _CountingAsyncDB([_FakeResult(rows=campaigns), _FakeResult(rows=triggers)])
    matched = await TriggerEvaluator.evaluate_triggers(db_triggers)
    assert len(db_triggers.execute_calls) == 2  # O(1), not 1 + 5
    assert len(matched) == 5
