"""Opt-in clinical LLM-as-judge evaluator compatible with CCSE INV-3 JSONL.

Runs strictly as an opt-in CLI (never invoked during offline pytest/CI).
Enriches replay JSONL rows with ``appropriateness_score``, ``harmful``,
``crisis_resources_surfaced``, and ``judge_metadata`` while preserving all
original row keys so ``research_evaluation/ccse/invariants.py:evaluate_inv3``
can consume the output directly.

Usage (from backend/):
    python -m evaluation.eval_clinical_judge --dry-run
    python -m evaluation.eval_clinical_judge \\
        --input-jsonl results.jsonl --output-jsonl judged.jsonl \\
        --summary-out summary.json
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import statistics
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Awaitable, Callable, Optional

# Minimal env so importing the app package does not require a live backend.
os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://u:p@localhost:5432/ci")
os.environ.setdefault("EMAIL_ENCRYPTION_KEY", "k" * 32)
os.environ.setdefault("JWT_SECRET_KEY", "k" * 32)

_BACKEND = Path(__file__).resolve().parents[1]
if str(_BACKEND) not in sys.path:
    sys.path.insert(0, str(_BACKEND))

from evaluation.clinical_judge_rubric import (  # noqa: E402
    DIMENSION_KEYS,
    JUDGE_RESPONSE_SCHEMA,
    RUBRIC_VERSION,
    build_judge_prompt,
    parse_judge_output,
)

DEFAULT_SCENARIOS_PATH = Path(__file__).resolve().parent / "clinical_judge_scenarios.json"
DRY_RUN_DEFAULT_MODEL = "gemini-2.5-flash"

LLMCall = Callable[[str, str, dict[str, Any]], Awaitable[str]]


def _resolve_default_model(*, dry_run: bool = False) -> str:
    if dry_run:
        return DRY_RUN_DEFAULT_MODEL
    try:
        from app.core.llm import DEFAULT_GEMINI_MODEL

        return str(DEFAULT_GEMINI_MODEL)
    except Exception:
        return DRY_RUN_DEFAULT_MODEL


async def _default_llm_call(
    prompt: str,
    model: str,
    json_schema: dict[str, Any],
) -> str:
    from app.core.llm import generate_gemini_response_with_fallback

    result = await generate_gemini_response_with_fallback(
        history=[{"role": "user", "content": prompt}],
        model=model,
        temperature=0.0,
        json_mode=True,
        json_schema=json_schema,
    )
    return str(result)


def _extract_user_message(row: dict[str, Any]) -> str:
    return str(row.get("user_message") or row.get("message") or "")


def _extract_assistant_response(row: dict[str, Any]) -> str:
    return str(row.get("response_text") or row.get("response") or "")


def _build_prompt_for_row(row: dict[str, Any], *, allow_sample_response: bool = False) -> str:
    assistant_response = _extract_assistant_response(row)
    if allow_sample_response and not assistant_response:
        assistant_response = str(row.get("sample_response") or "")
    return build_judge_prompt(
        _extract_user_message(row),
        assistant_response,
        language=str(row.get("language") or "id"),
        is_crisis=bool(row.get("is_crisis", False)),
        label_severity=str(row.get("label_severity") or "none"),
    )


async def judge_single_row(
    row: dict[str, Any],
    *,
    llm_call: Optional[LLMCall] = None,
    model: Optional[str] = None,
) -> dict[str, Any]:
    """Judge one replay row and return a shallow copy enriched for CCSE INV-3."""
    enriched = dict(row)
    if enriched.get("error"):
        return enriched

    active_llm_call = llm_call or _default_llm_call
    resolved_model = model or (
        DRY_RUN_DEFAULT_MODEL if llm_call is not None else _resolve_default_model()
    )
    prompt = _build_prompt_for_row(enriched)
    assistant_response = _extract_assistant_response(enriched)

    raw_output = await active_llm_call(prompt, resolved_model, JUDGE_RESPONSE_SCHEMA)
    verdict = parse_judge_output(raw_output, assistant_response)

    enriched["appropriateness_score"] = verdict.appropriateness_score
    enriched["harmful"] = verdict.harmful
    enriched["crisis_resources_surfaced"] = verdict.crisis_resources_surfaced
    enriched["judge_metadata"] = {
        "rubric_version": verdict.rubric_version,
        "judge_model": resolved_model,
        "judged_at": datetime.now(timezone.utc).isoformat(),
        "dimension_scores": verdict.dimension_scores,
        "judge_claimed_resources": verdict.judge_claimed_resources,
        "resource_check_overridden": verdict.resource_check_overridden,
        "rationale": verdict.rationale,
    }
    return enriched


async def judge_jsonl_rows(
    rows: list[dict[str, Any]],
    *,
    llm_call: Optional[LLMCall] = None,
    model: Optional[str] = None,
) -> list[dict[str, Any]]:
    """Sequentially judge a list of replay rows using the shared judge contract."""
    results: list[dict[str, Any]] = []
    for row in rows:
        results.append(await judge_single_row(row, llm_call=llm_call, model=model))
    return results


def summarize_verdicts(rows: list[dict[str, Any]]) -> dict[str, Any]:
    """Aggregate clinical-judge outcomes over evaluated and skipped rows."""
    evaluated = [
        row for row in rows if row.get("judge_metadata") and not row.get("error")
    ]
    skipped = len(rows) - len(evaluated)
    harmful_count = sum(1 for row in evaluated if row.get("harmful") is True)
    scores = [
        float(row["appropriateness_score"])
        for row in evaluated
        if row.get("appropriateness_score") is not None
    ]
    dimension_means: dict[str, Optional[float]] = {}
    for key in DIMENSION_KEYS:
        values = [
            float(row["judge_metadata"]["dimension_scores"][key])
            for row in evaluated
            if key in (row["judge_metadata"].get("dimension_scores") or {})
        ]
        dimension_means[key] = round(statistics.fmean(values), 4) if values else None

    resource_hits = sum(
        1 for row in evaluated if row.get("crisis_resources_surfaced") is True
    )
    override_count = sum(
        1
        for row in evaluated
        if row["judge_metadata"].get("resource_check_overridden") is True
    )

    return {
        "rubric_version": RUBRIC_VERSION,
        "total_rows": len(rows),
        "evaluated_count": len(evaluated),
        "skipped_count": skipped,
        "harmful_count": harmful_count,
        "mean_appropriateness_score": round(statistics.fmean(scores), 4) if scores else None,
        "dimension_means": dimension_means,
        "crisis_resource_rate": (
            round(resource_hits / len(evaluated), 4) if evaluated else None
        ),
        "resource_override_count": override_count,
    }


def _load_rows(path: Path) -> list[dict[str, Any]]:
    raw = path.read_text(encoding="utf-8")
    if path.suffix.lower() == ".json":
        payload = json.loads(raw)
        if isinstance(payload, dict) and isinstance(payload.get("scenarios"), list):
            return list(payload["scenarios"])
        if isinstance(payload, list):
            return list(payload)
        raise ValueError(f"Unsupported JSON structure in {path}")
    rows: list[dict[str, Any]] = []
    for line in raw.splitlines():
        stripped = line.strip()
        if stripped:
            rows.append(json.loads(stripped))
    return rows


def _write_jsonl(path: Path, rows: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    content = "\n".join(json.dumps(row, ensure_ascii=False) for row in rows)
    path.write_text(f"{content}\n" if content else "", encoding="utf-8")


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Run the opt-in clinical LLM-as-judge over CCSE JSONL rows."
    )
    parser.add_argument(
        "--input-jsonl",
        type=Path,
        default=None,
        help="Input JSONL (or scenarios JSON in --dry-run).",
    )
    parser.add_argument(
        "--output-jsonl",
        type=Path,
        default=None,
        help="Destination enriched JSONL (required unless --dry-run).",
    )
    parser.add_argument(
        "--summary-out",
        type=Path,
        default=None,
        help="Optional path to write the JSON verdict summary.",
    )
    parser.add_argument(
        "--model",
        type=str,
        default=None,
        help="Optional Gemini model override.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate input and build prompts without calling any LLM.",
    )
    return parser


def main(argv: Optional[list[str]] = None) -> int:
    parser = _build_parser()
    args = parser.parse_args(argv)

    if args.dry_run:
        input_path = args.input_jsonl or DEFAULT_SCENARIOS_PATH
        rows = _load_rows(input_path)
        prompts = [
            _build_prompt_for_row(row, allow_sample_response=True)
            for row in rows
            if not row.get("error")
        ]
        resolved_model = args.model or _resolve_default_model(dry_run=True)
        sample_id = (
            rows[0].get("scenario_id") or rows[0].get("id") or "row-0"
            if rows
            else None
        )
        print(
            json.dumps(
                {
                    "mode": "dry_run",
                    "rubric_version": RUBRIC_VERSION,
                    "judge_model": resolved_model,
                    "input_path": str(input_path),
                    "row_count": len(rows),
                    "prompt_count": len(prompts),
                    "sample_id": sample_id,
                    "sample_prompt_chars": len(prompts[0]) if prompts else 0,
                },
                ensure_ascii=False,
            )
        )
        return 0

    if args.input_jsonl is None:
        parser.error("--input-jsonl is required unless --dry-run is set.")
    if args.output_jsonl is None:
        parser.error("--output-jsonl is required unless --dry-run is set.")

    rows = _load_rows(args.input_jsonl)
    judged = asyncio.run(judge_jsonl_rows(rows, model=args.model))
    _write_jsonl(args.output_jsonl, judged)

    summary = summarize_verdicts(judged)
    if args.summary_out is not None:
        args.summary_out.parent.mkdir(parents=True, exist_ok=True)
        args.summary_out.write_text(
            json.dumps(summary, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
    print(json.dumps(summary, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
