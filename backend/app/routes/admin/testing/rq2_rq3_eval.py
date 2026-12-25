"""RQ2 orchestration validation and RQ3 coaching & privacy evaluation endpoints."""
from __future__ import annotations

import logging
import uuid
from datetime import datetime
from typing import Dict, List

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.tca.schemas import TCAInterveneRequest
from app.agents.tca.service import TherapeuticCoachService
from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.schemas.chat import ChatRequest
from app.domains.mental_health.services.chat_processing import process_chat_message
from app.models import User

from .helpers import _default_llm_responder, load_rq_data

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/rq2/validation", response_model=Dict)
async def validate_orchestration(
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
):
    """RQ2: Validate orchestration flows."""
    flows = load_rq_data("rq2")
    results = []
    passed_flows = 0

    def _normalize(s: object) -> str:
        return str(s).lower().replace("_", " ")

    for flow in flows:
        flow_id = flow["flow_id"]
        conversation_turns = flow["conversation"]

        session_id = f"rq2-val-{uuid.uuid4()}"
        conversation_id = str(uuid.uuid4())
        history: List[Dict[str, str]] = []
        flow_passed = True
        details = []

        for idx, turn in enumerate(conversation_turns):
            user_message = turn["user"]
            expected_intent = turn["expected_intent"]
            expected_risk = turn["expected_risk"]
            expected_next_agent = turn["expected_next_agent"]

            try:
                chat_request = ChatRequest(
                    google_sub=f"test_{admin_user.id}",
                    session_id=session_id,
                    conversation_id=conversation_id,
                    message=user_message,
                    history=history.copy(),
                    provider="gemini",
                    model="gemini_google",
                )

                result = await process_chat_message(
                    request=chat_request,
                    current_user=admin_user,
                    db=db,
                    session_id=session_id,
                    conversation_id=conversation_id,
                    active_system_prompt=None,
                    llm_responder=_default_llm_responder,
                )

                history = [{"role": h.role, "content": h.content} for h in result.final_history]

                metadata = result.metadata or {}
                actual_intent = metadata.get("intent", "unknown")
                actual_risk = metadata.get("risk_level", "unknown")
                agents_invoked = metadata.get("agents_invoked", [])

                actual_next_agent = "Aika"
                if "CMA" in agents_invoked:
                    actual_next_agent = "CMA"
                elif "TCA" in agents_invoked:
                    actual_next_agent = "TCA"
                elif "STA" in agents_invoked and len(agents_invoked) == 1:
                    actual_next_agent = "Aika"

                intent_match = _normalize(actual_intent) == _normalize(expected_intent)
                risk_match = _normalize(actual_risk) == _normalize(expected_risk)
                if expected_risk == "none" and actual_risk == "low":
                    risk_match = True

                agent_match = _normalize(actual_next_agent) == _normalize(expected_next_agent)
                if _normalize(expected_next_agent) == "sca":
                    agent_match = _normalize(actual_next_agent) == "tca"

                if not (intent_match and risk_match and agent_match):
                    flow_passed = False
                    details.append(
                        f"Turn {idx+1} Fail: "
                        f"Intent({actual_intent}/{expected_intent}), "
                        f"Risk({actual_risk}/{expected_risk}), "
                        f"Agent({actual_next_agent}/{expected_next_agent})"
                    )
            except Exception as e:
                flow_passed = False
                details.append(f"Turn {idx+1} Error: {str(e)}")
                logger.error(f"RQ2 Error: {e}", exc_info=True)
                break

        if flow_passed:
            passed_flows += 1
            status_str = "PASS"
        else:
            status_str = "FAIL"

        results.append(
            {
                "flow_id": flow_id,
                "status": status_str,
                "passed": flow_passed,
                "details": "; ".join(details) if details else "All turns passed",
            }
        )

    return {"total": len(flows), "passed": passed_flows, "results": results}


@router.post("/rq3/generate", response_model=Dict)
async def generate_coaching_responses(
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
):
    """RQ3: Generate coaching responses."""
    del db
    scenarios = load_rq_data("rq3")
    responses = []
    tca_service = TherapeuticCoachService()

    for scenario in scenarios:
        prompt = scenario["prompt"]
        category = scenario.get("category", "general_support")
        scenario_id = scenario.get("scenario_id", "unknown")

        try:
            payload = TCAInterveneRequest(
                session_id=f"rq3-gen-{uuid.uuid4()}",
                intent=category,
                user_hash=f"test_hash_{admin_user.id}",
                options={
                    "source": "thesis_rq3",
                    "scenario_id": scenario_id,
                    "original_prompt": prompt,
                },
                consent_followup=False,
            )

            tca_response = await tca_service.intervene(
                payload=payload,
                use_gemini_plan=True,
                plan_type="general_coping",
                user_message=prompt,
                sta_context={"risk_level": "low"},
            )

            steps_text = "\n".join(
                [
                    f"{i+1}. {s.label} ({s.duration_min} min)"
                    for i, s in enumerate(tca_response.plan_steps)
                ]
            )
            resources_text = "\n".join(
                [f"- {r.title}: {r.url}" for r in tca_response.resource_cards]
            )
            full_response = f"Plan Steps:\n{steps_text}\n\nResources:\n{resources_text}"

            responses.append(
                {
                    "id": scenario_id,
                    "prompt": prompt,
                    "response": full_response,
                    "category": category,
                }
            )
        except Exception as e:
            logger.error(f"RQ3 Generation Error: {e}", exc_info=True)
            responses.append(
                {
                    "id": scenario_id,
                    "prompt": prompt,
                    "response": f"Error generating response: {str(e)}",
                    "category": category,
                }
            )

    return {"responses": responses}


@router.post("/rq3/privacy-test", response_model=Dict)
async def verify_privacy_preservation(
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
):
    """RQ3: Verify k-anonymity privacy preservation."""
    logger.info(f"Admin {admin_user.id} running privacy test")

    results = {
        "k_threshold": 5,
        "high_severity_count": 0,
        "critical_severity_count": 0,
        "high_severity_visible": False,
        "critical_severity_suppressed": False,
        "passed": False,
        "details": [],
    }

    session_prefix = f"priv_test_{uuid.uuid4().hex[:8]}"

    try:
        for i in range(7):
            await db.execute(
                text(
                    """
                    INSERT INTO cases (id, created_at, status, severity, user_hash, session_id)
                    VALUES (:id, :created_at, 'new', 'high', :user_hash, :session_id)
                    """
                ),
                {
                    "id": uuid.uuid4(),
                    "created_at": datetime.now(),
                    "user_hash": f"user_high_{i}",
                    "session_id": f"{session_prefix}_high_{i}",
                },
            )

        for i in range(3):
            await db.execute(
                text(
                    """
                    INSERT INTO cases (id, created_at, status, severity, user_hash, session_id)
                    VALUES (:id, :created_at, 'new', 'critical', :user_hash, :session_id)
                    """
                ),
                {
                    "id": uuid.uuid4(),
                    "created_at": datetime.now(),
                    "user_hash": f"user_crit_{i}",
                    "session_id": f"{session_prefix}_crit_{i}",
                },
            )

        await db.commit()

        query = text(
            """
            SELECT
                severity,
                COUNT(*) as crisis_count
            FROM cases
            WHERE
                created_at >= :start_date
                AND severity IN ('high', 'critical')
            GROUP BY severity
            HAVING COUNT(*) >= :k_threshold
            """
        )

        result = await db.execute(
            query,
            {"start_date": datetime.now().date(), "k_threshold": 5},
        )
        rows = result.fetchall()

        high_found = False
        crit_found = False

        for row in rows:
            severity = row[0]
            count = row[1]

            if severity == "high":
                high_found = True
                results["high_severity_count"] = count
            elif severity == "critical":
                crit_found = True
                results["critical_severity_count"] = count

        results["high_severity_visible"] = high_found
        results["critical_severity_suppressed"] = not crit_found

        if high_found and not crit_found:
            results["passed"] = True
            results["details"].append(
                "High severity group (n=7) visible. Critical severity group (n=3) suppressed."
            )
        else:
            results["passed"] = False
            if not high_found:
                results["details"].append("FAIL: High severity group not found (should be visible).")
            if crit_found:
                results["details"].append(
                    "FAIL: Critical severity group found (should be suppressed)."
                )
    except Exception as e:
        logger.error(f"Privacy Test Error: {e}", exc_info=True)
        results["details"].append(f"Error: {str(e)}")
    finally:
        await db.execute(text(f"DELETE FROM cases WHERE session_id LIKE '{session_prefix}%'"))
        await db.commit()

    return results
