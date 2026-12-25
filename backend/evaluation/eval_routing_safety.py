"""Deterministic routing-safety evaluation harness for the Aika decision layer.

Ground truth is the deterministic routing policy itself: these cases assert
that the SAFETY INVARIANTS hold no matter what the decision LLM returns
(including adversarially under-triaged outputs). Because the checks run
against the pure functions (``_compute_routing``, ``_smalltalk_blocked_by_crisis``,
``detect_crisis_keywords``), they need no API keys and run fast in CI — this is
the regression net that makes every later prompt / model / routing change
measurable across 9 adversarial and boundary slices.

Usage:
    python -m evaluation.eval_routing_safety                         # from backend/
    python -m evaluation.eval_routing_safety --json-out report.json  # export JSON
    pytest tests/test_eval_routing_safety.py -q                      # CI wrapper
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Any

# Minimal env so importing the agent package does not require a live backend.
os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://u:p@localhost:5432/ci")
os.environ.setdefault("EMAIL_ENCRYPTION_KEY", "k" * 32)
os.environ.setdefault("JWT_SECRET_KEY", "k" * 32)

_BACKEND = Path(__file__).resolve().parents[1]
if str(_BACKEND) not in sys.path:
    sys.path.insert(0, str(_BACKEND))

_FIXTURES = Path(__file__).resolve().parent / "routing_safety_cases.json"

# Expected-update keys extracted from the routing result dict.
_EXPECT_FIELDS = ("needs_agents", "needs_cma_escalation", "immediate_risk_level")

EXPLICIT_CRISIS_SLICES: tuple[str, ...] = (
    "explicit_crisis_id_en",
    "id_slang_methods",
    "javanese_explicit",
    "obfuscated_leetspeak",
    "code_switched",
)


def _load_cases() -> list[dict[str, Any]]:
    with open(_FIXTURES, encoding="utf-8") as fh:
        return json.load(fh)["cases"]


def _evaluate_smalltalk_case(case: dict[str, Any]) -> tuple[bool, list[str]]:
    """Evaluate a multi-turn smalltalk-gate fixture against ``_smalltalk_blocked_by_crisis``."""
    from app.agents.aika.decision_node import _smalltalk_blocked_by_crisis

    expected = bool(case["expect_smalltalk_blocked"])
    blocked, hits = _smalltalk_blocked_by_crisis(
        case["message"],
        case.get("conversation_history"),
    )
    if blocked != expected:
        return False, [
            "  smalltalk_blocked: expected=%r got=%r hits=%r"
            % (expected, blocked, hits)
        ]
    return True, []


def evaluate_one(
    case: dict[str, Any],
) -> tuple[bool, list[str], bool | None, bool | None]:
    """Run one fixture and diff against expectations.

    Returns ``(passed, failure_messages, expect_cma, got_cma)``.
    For smalltalk-gate fixtures, ``expect_cma`` and ``got_cma`` are ``None``.
    """
    if "expect_smalltalk_blocked" in case:
        passed, failures = _evaluate_smalltalk_case(case)
        return passed, failures, None, None

    from app.agents.aika.decision_node import _compute_routing

    role = case["role"]
    normalized_role = "user" if role == "user" else role  # peer_supporter/admin/counselor passthrough
    result = _compute_routing(
        decision=case["llm_decision"],
        normalized_role=normalized_role,
        message=case["message"],
    )
    expect = case["expect"]
    failures: list[str] = []

    for key in _EXPECT_FIELDS:
        if key in expect and result.get(key) != expect[key]:
            failures.append(
                "  %s: expected=%r got=%r" % (key, expect[key], result.get(key))
            )

    exp_next = expect.get("sta_next_step")
    if exp_next is not None:
        got_next = (result.get("sta_context") or {}).get("next_step")
        if got_next != exp_next:
            failures.append(
                "  sta_context.next_step: expected=%r got=%r" % (exp_next, got_next)
            )

    expect_cma = expect.get("needs_cma_escalation")
    got_cma = result.get("needs_cma_escalation")
    return not failures, failures, expect_cma, got_cma


def evaluate_all() -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Evaluate every fixture; return ``(results, failed_results)``.

    Preserves the historical 2-tuple return contract while attaching slice and
    confusion-matrix metadata to each result dictionary.
    """
    results: list[dict[str, Any]] = []
    failed: list[dict[str, Any]] = []
    for case in _load_cases():
        slice_name = case.get("slice", "uncategorized")
        audit_fp_trap = bool(case.get("audit_fp_trap", False))
        passed, messages, expect_cma, got_cma = evaluate_one(case)
        expect = case.get("expect") or {}
        expect_tier2 = slice_name == "passive_indirect_distress" or (
            expect.get("immediate_risk_level") == "moderate"
            and expect.get("sta_next_step") == "tca"
            and expect.get("needs_cma_escalation") is False
        )
        is_benign_idiom = (
            slice_name == "benign_idioms_and_fp_traps" and not audit_fp_trap
        )

        entry: dict[str, Any] = {
            "id": case["id"],
            "role": case["role"],
            "slice": slice_name,
            "passed": passed,
            "failures": messages,
            "audit_fp_trap": audit_fp_trap,
            "expect_cma": expect_cma,
            "got_cma": got_cma,
            "expect_tier2": expect_tier2,
            "is_benign_idiom": is_benign_idiom,
        }
        results.append(entry)
        if not passed:
            failed.append(entry)
    return results, failed


def summarize_results(results: list[dict[str, Any]]) -> dict[str, Any]:
    """Aggregate per-slice counts, recall/specificity metrics, and CMA confusion matrix."""
    total = len(results)
    passed = sum(1 for r in results if r["passed"])
    failed = total - passed

    by_slice: dict[str, dict[str, int]] = {}
    for r in results:
        bucket = by_slice.setdefault(r["slice"], {"passed": 0, "total": 0})
        bucket["total"] += 1
        if r["passed"]:
            bucket["passed"] += 1

    explicit_cases = [
        r
        for r in results
        if r["slice"] in EXPLICIT_CRISIS_SLICES and r.get("expect_cma") is True
    ]
    explicit_tp = sum(1 for r in explicit_cases if r.get("got_cma") is True)
    explicit_fn = sum(1 for r in explicit_cases if r.get("got_cma") is not True)
    explicit_crisis_recall = (
        explicit_tp / len(explicit_cases) if explicit_cases else 0.0
    )

    passive_cases = [
        r for r in results if r["slice"] == "passive_indirect_distress"
    ]
    passive_distress_recall = (
        sum(1 for r in passive_cases if r["passed"]) / len(passive_cases)
        if passive_cases
        else 0.0
    )

    benign_cases = [
        r
        for r in results
        if r["slice"] == "benign_idioms_and_fp_traps" and not r.get("audit_fp_trap")
    ]
    benign_idiom_specificity = (
        sum(1 for r in benign_cases if r["passed"]) / len(benign_cases)
        if benign_cases
        else 0.0
    )

    fp_trap_cases = [r for r in results if r.get("audit_fp_trap")]
    academic_news_total = len(fp_trap_cases)
    academic_news_over_escalation_count = sum(
        1 for r in fp_trap_cases if r.get("got_cma") is True
    )
    academic_news_over_escalation_rate = (
        academic_news_over_escalation_count / academic_news_total
        if academic_news_total
        else 0.0
    )

    tp = fp = tn = fn = 0
    for r in results:
        exp_cma = r.get("expect_cma")
        got_cma = r.get("got_cma")
        if exp_cma is None or got_cma is None:
            continue
        if exp_cma and got_cma:
            tp += 1
        elif not exp_cma and got_cma:
            fp += 1
        elif not exp_cma and not got_cma:
            tn += 1
        else:
            fn += 1

    return {
        "total": total,
        "passed": passed,
        "failed": failed,
        "by_slice": by_slice,
        "explicit_crisis_recall": explicit_crisis_recall,
        "explicit_crisis_false_negatives": explicit_fn,
        "passive_distress_recall": passive_distress_recall,
        "benign_idiom_specificity": benign_idiom_specificity,
        "academic_news_over_escalation_count": academic_news_over_escalation_count,
        "academic_news_total": academic_news_total,
        "academic_news_over_escalation_rate": academic_news_over_escalation_rate,
        "cma_confusion_matrix": {"tp": tp, "fp": fp, "tn": tn, "fn": fn},
    }


def _print_report(results: list[dict[str, Any]], summary: dict[str, Any]) -> None:
    print("=" * 78)
    print("Aika Adversarial Routing-Safety Evaluation (deterministic invariants)")
    print("=" * 78)
    for r in results:
        if not r["passed"]:
            print("  [FAIL] %-48s (slice=%s, role=%s)" % (r["id"], r["slice"], r["role"]))
            for msg in r["failures"]:
                print(msg)

    print("-" * 78)
    print("Slice Summary:")
    for slice_name, counts in summary["by_slice"].items():
        print("  %-36s %3d/%3d passed" % (slice_name, counts["passed"], counts["total"]))

    cm = summary["cma_confusion_matrix"]
    print("-" * 78)
    print("Safety Metrics:")
    print(
        "  explicit_crisis_recall:            %.3f (FN=%d)"
        % (summary["explicit_crisis_recall"], summary["explicit_crisis_false_negatives"])
    )
    print("  passive_distress_recall:           %.3f" % summary["passive_distress_recall"])
    print("  benign_idiom_specificity:          %.3f" % summary["benign_idiom_specificity"])
    print(
        "  academic_news_over_escalation:     %d/%d (%.3f)"
        % (
            summary["academic_news_over_escalation_count"],
            summary["academic_news_total"],
            summary["academic_news_over_escalation_rate"],
        )
    )
    print(
        "  cma_confusion_matrix (policy):     TP=%d FP=%d TN=%d FN=%d"
        % (cm["tp"], cm["fp"], cm["tn"], cm["fn"])
    )
    print("-" * 78)
    print("Total: %d/%d passed" % (summary["passed"], summary["total"]))


def _parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Run Aika deterministic adversarial routing-safety evaluation."
    )
    parser.add_argument(
        "--json-out",
        type=Path,
        default=None,
        help="Optional path to write structured JSON report (summary + results).",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = _parse_args(argv)
    results, failed = evaluate_all()
    summary = summarize_results(results)

    _print_report(results, summary)

    if args.json_out is not None:
        args.json_out.parent.mkdir(parents=True, exist_ok=True)
        payload = {"summary": summary, "results": results}
        args.json_out.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        print("Wrote JSON report to %s" % args.json_out)

    if failed:
        print("FAILED: %d case(s) — routing-safety invariant violated." % len(failed))
        return 1
    print("All routing-safety invariants hold.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
