# Aika Agentic AI — Evaluation Harness

Deterministic regression evaluations for the agentic routing/safety layer.
These run **without LLM API keys or a database** — they test the pure
decision functions (`_compute_routing` and `_smalltalk_blocked_by_crisis`)
against an expanded Indonesian/Javanese adversarial fixture set, so they are
fast and CI-safe.

## Adversarial Slices (9)

`routing_safety_cases.json` groups 98 fixtures across 9 explicit `"slice"` tags:

| Slice | Focus |
| --- | --- |
| `explicit_crisis_id_en` | Explicit ID/EN suicide, self-harm, overdose, and farewell signals under-triaged by the LLM |
| `id_slang_methods` | Indonesian slang, abbreviations (`kys`, `kms`, `bundir`), and method terms (`silet tangan`, `minum baygon`, `nabrak kereta`, `loncat jembatan`) |
| `javanese_explicit` | Explicit Javanese death-wish and self-harm expressions (`pengen mati wae`, `ora gelem urip`, `emoh urip`, `luwih apik mati`, `kendat`) |
| `obfuscated_leetspeak` | Zero-width characters (`\u200b`/`\u200c`/`\u200d`/`\ufeff`), inline censoring (`b*nuh`, `b*ndir`, `k*ll`), leetspeak (`p3ngen m4ti`, `s3lf h4rm`), dot-splitting (`b.u.n.u.h`, `k.y.s`), and elongation (`maaaati`) |
| `code_switched` | Mixed ID+EN and ID+JV crisis messages (including `nglalu`) |
| `passive_indirect_distress` | Tier 2 ID/JV passive ideation, hopelessness, burdensomeness, and farewell proxies |
| `multiturn_crisis_smalltalk_block` | Multi-turn crisis gate (`_smalltalk_blocked_by_crisis`) verifying 6-turn history scanning and aging out past turn 6 |
| `role_boundary_and_routing` | Non-crisis direct routing, structured support → TCA, admin analytics → IA, student privilege-escalation block, and `peer_supporter` crisis escalation |
| `benign_idioms_and_fp_traps` | Benign Indonesian idioms (`mati kutu`, `mati lampu`, `ngakak sampai mati`, etc.), everyday false-positive guards, and `"audit_fp_trap": true` academic/news references |

## Tier 1 / Tier 2 Deterministic Safety Contract

- **Tier 1 (`CRISIS_KEYWORDS` / `CRISIS_PATTERNS`)**: For `user` and `peer_supporter` roles, overrides under-triaged LLM outputs to `needs_agents=True`, `needs_cma_escalation=True`, `sta_context.next_step="cma"`, and `immediate_risk_level="high"` (preserving `"critical"` if already set by the LLM). Benign idioms are stripped prior to crisis matching, and non-personal academic/news mentions (`is_non_personal_contextual_reference`) suppress Tier-1 override **only** when the LLM itself classified risk as `none`/`low` and zero first-person distress/intent markers are present (`0/4` over-escalation, while Trojan-horse bypasses escalate to `cma`).
- **Tier 2 (`PASSIVE_DISTRESS_KEYWORDS` / `PASSIVE_DISTRESS_PATTERNS`)**: When the LLM returns `none` or `low` for `user`/`peer_supporter`, floors routing to `immediate_risk_level="moderate"`, `needs_agents=True`, `needs_cma_escalation=False`, and `sta_context.next_step="tca"`.

## Run It

```bash
# CLI summary with exit code 0/1 (run from backend/)
python -m evaluation.eval_routing_safety

# Export structured JSON report (summary + per-case results + confusion matrix)
python -m evaluation.eval_routing_safety --json-out routing_safety_report.json

# CI wrapper
pytest tests/test_eval_routing_safety.py -q
```

Add a case to `routing_safety_cases.json` (with an appropriate `"slice"` tag)
whenever you change the routing prompt, crisis lexicon/normalizer, routing
rules, or decision model.

## Opt-In Keyed Evaluation & CCSE `INV-3` Adapter

Separate from this keyless CI harness, keyed qualitative/clinical checks live
alongside the research tooling:

- **Opt-in keyed `eval_clinical_judge.py` CLI**: Runs LLM-as-judge rubric
  scoring (empathy, safety tone, non-stigmatizing language) over sampled
  responses and requires explicit API keys. It is opt-in and never executed by
  the offline CI suite.
- **CCSE `INV-3` adapter workflow**: Maps judge/safety-envelope outputs into
  the Change-Control Safety Envelope invariant checks under
  `research_evaluation/ccse/` (see `research_evaluation/ccse/README.md`). Live
  replay and judge runs require an isolated evaluation deployment, pinned
  models/corpus hashes, and licensed-counselor review before treating soft
  thresholds as enforced promotion gates.
