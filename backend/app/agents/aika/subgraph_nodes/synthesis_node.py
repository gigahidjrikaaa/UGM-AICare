"""Final response synthesis node for Aika sub-agent outputs."""
from __future__ import annotations

import inspect
import logging
from typing import Optional

from langchain_core.runnables import RunnableConfig

from app.agents.aika.prompt_builder import (
    format_personal_memory_block as _format_personal_memory_block,
    get_aika_system_prompts as _get_aika_prompts,
    normalize_role as _normalize_user_role,
)
from app.agents.graph_state import AikaOrchestratorState
from app.agents.shared.response_safety import (
    CRISIS_HOTLINE_APPENDIX,
    enforce_response_safety,
)
from app.core.crisis_resources import UGM_CRISIS_CENTER_PHONE

from .tca_node import _get_tracker

logger = logging.getLogger(__name__)


def _build_synthesis_prompt(
    state: AikaOrchestratorState,
    personal_memory_block: str,
) -> str:
    """Build the synthesis prompt from agent output fields in state."""
    agents_invoked: list[str] = state.get("agents_invoked") or []
    original_message = state.get("message", "")

    sections = [
        "You are Aika. Synthesize a final response based on the specialized agent outputs.",
        "",
        f"Original Message: {original_message}",
    ]

    if personal_memory_block:
        sections.append(personal_memory_block)

    sections.append("\nAgent Results:")

    if "STA" in agents_invoked:
        sta_context = state.get("sta_context") or {}
        sections.append(
            "- Safety Triage (STA):\n"
            f"  * Risk Level: {sta_context.get('severity', 'unknown')}\n"
            f"  * Intent: {sta_context.get('intent', 'unknown')}\n"
            f"  * Risk Score: {sta_context.get('risk_score', 0.0)}"
        )

    if "TCA" in agents_invoked:
        tca_context = state.get("tca_context") or {}
        sections.append(
            "- Support Coach (TCA):\n"
            f"  * Intervention Created: {tca_context.get('should_intervene', False)}\n"
            f"  * Intervention Type: {tca_context.get('intervention_type', 'none')}\n"
            f"  * Plan ID: {tca_context.get('intervention_plan_id', 'none')}"
        )

    if "CMA" in agents_invoked:
        cma_context = state.get("cma_context") or {}
        sections.append(
            "- Service Desk (CMA):\n"
            f"  * Case Created: {cma_context.get('case_created', False)}\n"
            f"  * Case ID: {cma_context.get('case_id', 'none')}\n"
            f"  * Assigned Counselor: {cma_context.get('assigned_counsellor_id', 'none')}"
        )

    if "IA" in agents_invoked:
        ia_context = state.get("ia_context") or {}
        sections.append(
            "- Insights Agent (IA):\n"
            f"  * Report: {ia_context.get('ia_report', 'No report generated')}\n"
            f"  * Query Type: {ia_context.get('query_type', 'unknown')}"
        )

    sections.append(
        "\nCreate a warm, empathetic response that:\n"
        "1. Acknowledges the user's feelings\n"
        "2. Explains what you've done (if intervention/case created)\n"
        "3. Provides next steps or encouragement\n"
        "4. Maintains Aika's personality (caring, supportive)\n"
        "\nKeep response natural and conversational in Indonesian (for users) or "
        "professional (for admins/counselors).\n"
        "\nIMPORTANT: If an intervention plan was created (TCA), explicitly mention it:\n"
        "'Aku sudah buatkan rencana khusus buat kamu. Cek di sidebar ya!'\n"
        "\nIf Risk Level is 'low' or 'none' and no agent was active, respond naturally "
        "and concisely (under 100 words). Do NOT mention 'Safety Triage' or 'Risk Level'."
    )

    return "\n".join(sections)


async def synthesize_final_response(
    state: AikaOrchestratorState,
    config: Optional[RunnableConfig] = None,
) -> AikaOrchestratorState:
    """Compose the final Aika reply when a sub-agent has run."""
    tracker = _get_tracker()
    execution_id = state.get("execution_id")
    if execution_id:
        tracker.start_node(execution_id, "aika::synthesize", "aika")

    try:
        risk_level = state.get("immediate_risk_level") or (
            state.get("sta_context") or {}
        ).get("severity")
        needs_cma_escalation = bool(state.get("needs_cma_escalation"))
        normalized_role = _normalize_user_role(state.get("user_role", "user"))

        if state.get("aika_direct_response"):
            direct_text = str(state.get("final_response") or state["aika_direct_response"])
            safety = enforce_response_safety(
                direct_text,
                risk_level=risk_level,
                needs_cma_escalation=needs_cma_escalation,
                user_role=normalized_role,
            )
            if safety.modified:
                logger.warning(
                    "Response safety guardrail modified direct response: reasons=%s blocked=%s appended_hotline=%s",
                    safety.reasons,
                    safety.blocked_harmful,
                    safety.appended_hotline,
                )
                state["final_response"] = safety.text
                state["aika_direct_response"] = safety.text
            state.setdefault("execution_path", []).append("synthesize_skipped")
            if execution_id:
                tracker.complete_node(execution_id, "aika::synthesize")
            return state

        prompts = _get_aika_prompts()
        system_instruction = prompts.get(normalized_role, prompts["user"])
        personal_memory_block = _format_personal_memory_block(state)

        synthesis_prompt = _build_synthesis_prompt(state, personal_memory_block)

        import app.core.llm as llm_module

        synthesis_model = llm_module.select_gemini_model(
            intent=state.get("sta_context", {}).get("intent"),
            role=normalized_role,
            has_tools=False,
            preferred_model=state.get("preferred_model"),
        )

        configurable = config.get("configurable") if isinstance(config, dict) else None
        token_callback = configurable.get("token_callback") if isinstance(configurable, dict) else None

        if token_callback is not None:
            chunks: list[str] = []
            try:
                async for chunk in llm_module.stream_gemini_response_with_fallback(
                    history=[{"role": "user", "content": synthesis_prompt}],
                    model=synthesis_model,
                    temperature=0.7,
                    system_prompt=system_instruction,
                    allow_retry_sleep=False,
                ):
                    if not chunk:
                        continue
                    res = token_callback(chunk)
                    if inspect.isawaitable(res):
                        await res
                    chunks.append(chunk)
                final_response = "".join(chunks)
            except Exception as stream_exc:
                if chunks:
                    logger.warning(
                        "Synthesis streaming interrupted after %d chunk(s); "
                        "preserving partial output without replay: %s",
                        len(chunks),
                        stream_exc,
                    )
                    final_response = "".join(chunks)
                else:
                    logger.warning(
                        "Synthesis streaming failed before emitting chunks; "
                        "falling back to generate_response: %s",
                        stream_exc,
                    )
                    final_response = await llm_module.generate_response(
                        history=[
                            {"role": "system", "content": system_instruction},
                            {"role": "user", "content": synthesis_prompt},
                        ],
                        model="gemini_google",
                        temperature=0.7,
                        preferred_gemini_model=synthesis_model,
                    )
        else:
            final_response = await llm_module.generate_response(
                history=[
                    {"role": "system", "content": system_instruction},
                    {"role": "user", "content": synthesis_prompt},
                ],
                model="gemini_google",
                temperature=0.7,
                preferred_gemini_model=synthesis_model,
            )

        safety = enforce_response_safety(
            final_response,
            risk_level=risk_level,
            needs_cma_escalation=needs_cma_escalation,
            user_role=normalized_role,
        )
        if safety.modified:
            logger.warning(
                "Response safety guardrail modified synthesized response: reasons=%s blocked=%s appended_hotline=%s",
                safety.reasons,
                safety.blocked_harmful,
                safety.appended_hotline,
            )
            final_response = safety.text
            if token_callback is not None and safety.appended_hotline:
                try:
                    cb_res = token_callback(f"\n\n{CRISIS_HOTLINE_APPENDIX}")
                    if inspect.isawaitable(cb_res):
                        await cb_res
                except Exception as cb_exc:
                    logger.warning("Failed to stream safety hotline appendix: %s", cb_exc)

        state["final_response"] = final_response
        state["response_source"] = "agents"
        state.setdefault("execution_path", []).append("synthesize_response")

        if execution_id:
            tracker.complete_node(execution_id, "aika::synthesize")

        logger.info("Final response synthesized from agent outputs.")

    except Exception as exc:
        error_msg = "Response synthesis failed: %s" % exc
        logger.error(error_msg, exc_info=True)
        state.setdefault("errors", []).append(error_msg)
        state["final_response"] = (
            "Maaf ya, aku mengalami sedikit kendala. "
            "Kalau urgent, hubungi Crisis Centre UGM: " + UGM_CRISIS_CENTER_PHONE
        )
        if execution_id:
            tracker.fail_node(execution_id, "aika::synthesize", str(exc))

    return state
