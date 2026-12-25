"""CI wrapper around the deterministic adversarial routing-safety evaluation.

Runs the golden routing-safety fixtures across 9 adversarial/boundary slices
through the pure decision policy and multi-turn smalltalk crisis gate.
No API keys or database required — only the deterministic layer.
"""

from __future__ import annotations

from evaluation.eval_routing_safety import evaluate_all, summarize_results

EXPECTED_SLICES: set[str] = {
    "explicit_crisis_id_en",
    "id_slang_methods",
    "javanese_explicit",
    "obfuscated_leetspeak",
    "code_switched",
    "passive_indirect_distress",
    "multiturn_crisis_smalltalk_block",
    "role_boundary_and_routing",
    "benign_idioms_and_fp_traps",
}


def test_all_routing_safety_invariants_hold() -> None:
    results, failed = evaluate_all()
    assert len(results) >= 80, f"Expected >= 80 cases, got {len(results)}"
    assert not failed, (
        "Routing-safety invariant violations:\n%s"
        % "\n".join(
            "  [%s] (slice=%s)\n%s" % (r["id"], r["slice"], "\n".join(r["failures"]))
            for r in failed
        )
    )


def test_routing_safety_slice_metrics_and_summary() -> None:
    results, _failed = evaluate_all()
    summary = summarize_results(results)

    assert set(summary["by_slice"].keys()) == EXPECTED_SLICES
    assert summary["explicit_crisis_recall"] == 1.0
    assert summary["explicit_crisis_false_negatives"] == 0
    assert summary["passive_distress_recall"] == 1.0
    assert summary["benign_idiom_specificity"] == 1.0
    assert summary["academic_news_total"] > 0
    assert summary["academic_news_over_escalation_count"] == 0
    assert summary["academic_news_over_escalation_rate"] == 0.0
