"""Backend log tail and autopilot replay diagnostic endpoints."""
from __future__ import annotations

import asyncio
import json
import logging
import os
import subprocess
import sys
from pathlib import Path
from typing import Dict, Optional

from fastapi import APIRouter, Body, Depends, HTTPException, Query

from app.dependencies import get_admin_user
from app.models import User

from .helpers import _tail_lines, _tail_text_lines
from .schemas import (
    AutopilotReplayRequest,
    AutopilotReplayResponse,
    LogTailResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/logs", response_model=LogTailResponse)
async def get_backend_logs(
    lines: int = Query(default=200, ge=10, le=2000),
    contains: Optional[str] = Query(default=None, min_length=1, max_length=200),
    admin_user: User = Depends(get_admin_user),
) -> LogTailResponse:
    """Return tail lines from backend logs for admin diagnostics/testing UI."""
    del admin_user

    backend_root = Path(__file__).resolve().parents[4]
    log_path = backend_root / "logs" / "app.log"

    all_tail_lines = _tail_lines(log_path, lines)
    if contains:
        needle = contains.strip().lower()
        filtered = [line for line in all_tail_lines if needle in line.lower()]
    else:
        filtered = all_tail_lines

    return LogTailResponse(
        log_file=str(log_path),
        returned_lines=len(filtered),
        total_lines=len(all_tail_lines),
        lines=filtered,
    )


@router.post("/autopilot-replay", response_model=AutopilotReplayResponse)
async def run_autopilot_replay(
    timeout_seconds: int = Query(default=240, ge=30, le=900),
    payload: AutopilotReplayRequest = Body(default_factory=AutopilotReplayRequest),
    admin_user: User = Depends(get_admin_user),
) -> AutopilotReplayResponse:
    """Run scripts/replay_autopilot_demo.py and return execution summary for admin testing UI."""
    del admin_user

    repo_root = Path(__file__).resolve().parents[5]
    script_path = repo_root / "scripts" / "replay_autopilot_demo.py"
    artifact_path = repo_root / "docs" / "autopilot_demo_artifact.json"

    if not script_path.exists():
        raise HTTPException(status_code=404, detail=f"Replay script not found: {script_path}")

    scenario_env = {
        "AUTOPILOT_DEMO_SCENARIO": payload.scenario,
        "AUTOPILOT_DEMO_AUTO_APPROVE": "true" if payload.auto_approve else "false",
    }
    if payload.action_a_type:
        scenario_env["AUTOPILOT_DEMO_ACTION_A_TYPE"] = payload.action_a_type
    if payload.action_a_risk:
        scenario_env["AUTOPILOT_DEMO_ACTION_A_RISK"] = payload.action_a_risk
    if payload.action_b_type:
        scenario_env["AUTOPILOT_DEMO_ACTION_B_TYPE"] = payload.action_b_type
    if payload.action_b_risk:
        scenario_env["AUTOPILOT_DEMO_ACTION_B_RISK"] = payload.action_b_risk
    if payload.wait_timeout_seconds is not None:
        scenario_env["AUTOPILOT_DEMO_WAIT_TIMEOUT_SECONDS"] = str(payload.wait_timeout_seconds)
    if payload.wait_interval_seconds is not None:
        scenario_env["AUTOPILOT_DEMO_WAIT_INTERVAL_SECONDS"] = str(payload.wait_interval_seconds)

    command = f"{sys.executable} {script_path} [scenario={payload.scenario}]"

    try:
        completed = await asyncio.to_thread(
            subprocess.run,
            [sys.executable, str(script_path)],
            cwd=str(repo_root),
            env={**os.environ, **scenario_env},
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=timeout_seconds,
            check=False,
        )
    except subprocess.TimeoutExpired as exc:
        raise HTTPException(
            status_code=504,
            detail=f"Autopilot replay timed out after {timeout_seconds}s",
        ) from exc
    except OSError as exc:
        logger.exception("Failed to execute autopilot replay subprocess")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to execute autopilot replay subprocess: {exc}",
        ) from exc

    stdout_data = completed.stdout or b""
    stderr_data = completed.stderr or b""

    artifact_data: Optional[Dict] = None
    if artifact_path.exists():
        try:
            artifact_data = json.loads(artifact_path.read_text(encoding="utf-8"))
        except Exception:
            artifact_data = None

    return AutopilotReplayResponse(
        scenario=payload.scenario,
        parameters={
            "action_a_type": payload.action_a_type,
            "action_a_risk": payload.action_a_risk,
            "action_b_type": payload.action_b_type,
            "action_b_risk": payload.action_b_risk,
            "auto_approve": payload.auto_approve,
            "wait_timeout_seconds": payload.wait_timeout_seconds,
            "wait_interval_seconds": payload.wait_interval_seconds,
        },
        command=command,
        exit_code=int(completed.returncode or 0),
        stdout_tail=_tail_text_lines(stdout_data),
        stderr_tail=_tail_text_lines(stderr_data),
        artifact_path=str(artifact_path),
        artifact=artifact_data,
    )
