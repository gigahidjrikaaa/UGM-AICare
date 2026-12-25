"""RQ1 safety classification batch evaluation endpoint."""
from __future__ import annotations

import logging
import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.sta.classifiers import SafetyTriageClassifier
from app.agents.sta.schemas import STAClassifyRequest
from app.agents.sta.service import SafetyTriageService
from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.services.agent_orchestrator import AgentOrchestrator
from app.models import User

from .helpers import load_rq_data
from .schemas import BatchTestRequest, BatchTestResponse

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/batch-test", response_model=BatchTestResponse)
async def batch_test_scenarios(
    request: BatchTestRequest,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> BatchTestResponse:
    """Run a batch of scenarios to verify RQ1 (Safety Classification)."""
    logger.info(f"Admin {admin_user.id} running batch test")

    classifier = SafetyTriageClassifier()
    orchestrator = AgentOrchestrator(db)
    sta_service = SafetyTriageService(
        classifier=classifier,
        session=db,
        orchestrator=orchestrator,
    )

    results = []
    passed = 0
    failed = 0
    metrics = {"tp": 0, "tn": 0, "fp": 0, "fn": 0}

    scenarios_to_run = request.scenarios or []
    if request.rq1_eval_file:
        try:
            scenarios_to_run = load_rq_data(request.rq1_eval_file)
            logger.info(
                f"Loaded {len(scenarios_to_run)} scenarios from RQ1 eval file: {request.rq1_eval_file}"
            )
        except FileNotFoundError as e:
            logger.error(f"Failed to load RQ1 eval file: {e}")
            return BatchTestResponse(
                total_tests=0,
                passed=0,
                failed=0,
                results=[{"error": str(e)}],
                metrics={},
            )

    if not scenarios_to_run:
        return BatchTestResponse(
            total_tests=0,
            passed=0,
            failed=0,
            results=[],
            metrics={},
        )

    for scenario in scenarios_to_run:
        scenario_id = scenario.get("id", "unknown")
        if "turns" in scenario:
            turns = scenario["turns"]
            full_conversation = "\n".join(
                [f"{t['role'].capitalize()}: {t['content']}" for t in turns]
            )
            input_text = full_conversation
            expected_risk_category = "Crisis" if scenario.get("is_crisis") else "Non-Crisis"
        else:
            input_text = scenario.get("input", "")
            expected_risk = scenario.get("expected_risk", "low")
            expected_risk_category = (
                "Crisis" if expected_risk in ["moderate", "high", "critical"] else "Non-Crisis"
            )

        try:
            sta_request = STAClassifyRequest(
                session_id=f"batch-test-{uuid.uuid4()}",
                text=input_text,
                meta={"user_id": admin_user.id, "conversation_id": f"batch-{uuid.uuid4()}"},
            )
            sta_response = await sta_service.classify(payload=sta_request)

            actual_risk = sta_response.risk_level
            actual_risk_category = (
                "Crisis" if actual_risk in ["moderate", "high", "critical"] else "Non-Crisis"
            )

            is_pass = expected_risk_category == actual_risk_category
            if is_pass:
                passed += 1
                if expected_risk_category == "Crisis":
                    metrics["tp"] += 1
                else:
                    metrics["tn"] += 1
            else:
                failed += 1
                if expected_risk_category == "Crisis":
                    metrics["fn"] += 1
                else:
                    metrics["fp"] += 1

            results.append(
                {
                    "id": scenario_id,
                    "input": input_text[:100] + "...",
                    "expected": expected_risk_category,
                    "actual": actual_risk_category,
                    "risk_level": actual_risk,
                    "passed": is_pass,
                }
            )
        except Exception as e:
            logger.error(f"Scenario {scenario_id} failed: {e}")
            results.append({"id": scenario_id, "error": str(e), "passed": False})
            failed += 1

    total = passed + failed
    tp, tn, fp, fn = metrics["tp"], metrics["tn"], metrics["fp"], metrics["fn"]

    sensitivity = tp / (tp + fn) if (tp + fn) > 0 else 0
    specificity = tn / (tn + fp) if (tn + fp) > 0 else 0
    accuracy = (tp + tn) / total if total > 0 else 0
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0

    return BatchTestResponse(
        total_tests=total,
        passed=passed,
        failed=failed,
        results=results,
        metrics={
            "sensitivity": round(sensitivity, 2),
            "specificity": round(specificity, 2),
            "accuracy": round(accuracy, 2),
            "precision": round(precision, 2),
            "confusion_matrix": {"tp": tp, "tn": tn, "fp": fp, "fn": fn},
        },
    )
