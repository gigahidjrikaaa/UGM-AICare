"""Core Gemini plan generation entrypoint and LLM call wrapper."""
from __future__ import annotations

import json
import logging
import sys
from types import ModuleType
from typing import Any, Dict, Optional

from app.core import llm
from app.core.llm import generate_gemini_response_with_fallback

logger = logging.getLogger(__name__)


def _pkg() -> ModuleType:
    """Resolve the ``gemini_plan_generator`` package dynamically for monkeypatching."""
    return sys.modules[__package__]


async def generate_gemini_response(**kwargs: Any) -> str:
    """Generate a Gemini response.

    This thin wrapper exists so unit tests can monkeypatch a stable symbol
    without needing to reach into lower-level LLM plumbing.
    """
    return await generate_gemini_response_with_fallback(**kwargs)


async def generate_personalized_plan(
    user_message: str,
    intent: str,
    plan_type: str,
    context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Generate a hyper-personalized support plan using Gemini AI."""
    pkg = _pkg()
    response_text = ""

    try:
        logger.info(f"Generating personalized plan: type={plan_type}, intent={intent}")

        system_prompt = pkg._get_system_prompt(plan_type)
        user_prompt = pkg._build_user_prompt(user_message, intent, plan_type, context)

        logger.debug(f"User prompt: {user_prompt[:200]}...")

        response_text = await pkg.generate_gemini_response(
            history=[{"role": "user", "content": user_prompt}],
            model=getattr(llm, "GEMINI_PRO_MODEL", "gemma-4-31b-it"),
            max_tokens=2048,
            temperature=0.5,
            system_prompt=system_prompt,
            return_full_response=False,
        )

        logger.debug(f"Gemini raw response: {response_text[:200]}...")

        if "```json" in response_text:
            json_start = response_text.find("```json") + 7
            json_end = response_text.find("```", json_start)
            response_text = response_text[json_start:json_end].strip()
        elif "```" in response_text:
            json_start = response_text.find("```") + 3
            json_end = response_text.find("```", json_start)
            response_text = response_text[json_start:json_end].strip()

        parsed_response = json.loads(response_text)

        if "plan_steps" not in parsed_response:
            logger.error("Gemini response missing 'plan_steps'")
            raise ValueError("Invalid response structure from Gemini")

        if "resource_cards" not in parsed_response:
            parsed_response["resource_cards"] = pkg._get_default_resources(intent)

        logger.info(
            f"Successfully generated plan with {len(parsed_response['plan_steps'])} steps"
        )

        return parsed_response

    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse Gemini JSON response: {e}\nResponse: {response_text}")

        repaired_plan = pkg._repair_truncated_json(response_text, intent)
        if repaired_plan:
            return repaired_plan

        return pkg._get_fallback_plan(plan_type, intent)
    except Exception as e:
        logger.error(f"Error generating personalized plan with Gemini: {e}", exc_info=True)
        return pkg._get_fallback_plan(plan_type, intent)
