"""Constants, enums, instrument references, and scoring thresholds for screening."""
from __future__ import annotations

from enum import Enum
from typing import Dict


class ScreeningDimension(str, Enum):
    """Mental health dimensions tracked through conversation.

    Each dimension maps to a validated psychological screening instrument:
    - DEPRESSION: PHQ-9 (Patient Health Questionnaire-9)
    - ANXIETY: GAD-7 (Generalized Anxiety Disorder-7)
    - STRESS: DASS-21 Stress Subscale
    - SLEEP: PSQI (Pittsburgh Sleep Quality Index)
    - SOCIAL: UCLA Loneliness Scale Version 3
    - ACADEMIC: Student Stress Inventory (university context)
    - SELF_WORTH: RSES (Rosenberg Self-Esteem Scale)
    - SUBSTANCE: AUDIT (Alcohol Use Disorders Identification Test)
    - CRISIS: C-SSRS (Columbia Suicide Severity Rating Scale)
    """

    DEPRESSION = "depression"       # PHQ-9: Mood, anhedonia, hopelessness
    ANXIETY = "anxiety"             # GAD-7: Worry, tension, panic
    STRESS = "stress"               # DASS-21: Overwhelm, pressure, burnout
    SLEEP = "sleep"                 # PSQI: Sleep quality, insomnia, fatigue
    SOCIAL = "social"               # UCLA: Isolation, loneliness, relationships
    ACADEMIC = "academic"           # SSI: Academic pressure, performance anxiety
    SELF_WORTH = "self_worth"       # RSES: Self-esteem, self-criticism
    SUBSTANCE = "substance"         # AUDIT: Alcohol, drugs, coping substance use
    CRISIS = "crisis"               # C-SSRS: Self-harm, suicidal ideation


class IndicatorSeverity(str, Enum):
    """Severity levels for extracted indicators."""

    NONE = "none"
    MILD = "mild"
    MODERATE = "moderate"
    SEVERE = "severe"
    CRITICAL = "critical"


INSTRUMENT_REFERENCES: Dict[str, Dict[str, str]] = {
    "depression": {
        "instrument": "PHQ-9",
        "full_name": "Patient Health Questionnaire-9",
        "reference": "Kroenke et al. (2001). Journal of General Internal Medicine, 16(9), 606-613",
        "domains": "anhedonia, depressed_mood, sleep, fatigue, appetite, worthlessness, concentration, psychomotor, suicidal_ideation",
    },
    "anxiety": {
        "instrument": "GAD-7",
        "full_name": "Generalized Anxiety Disorder-7",
        "reference": "Spitzer et al. (2006). Archives of Internal Medicine, 166(10), 1092-1097",
        "domains": "nervous, uncontrollable_worry, excessive_worry, trouble_relaxing, restlessness, irritability, fear_of_awful",
    },
    "stress": {
        "instrument": "DASS-21 Stress",
        "full_name": "Depression Anxiety Stress Scales - Stress Subscale",
        "reference": "Lovibond & Lovibond (1995). Behaviour Research and Therapy, 33(3), 335-343",
        "domains": "difficulty_relaxing, nervous_energy, agitation, irritable_overreactive, impatience, overwhelm, intolerance",
    },
    "sleep": {
        "instrument": "PSQI",
        "full_name": "Pittsburgh Sleep Quality Index",
        "reference": "Buysse et al. (1989). Psychiatry Research, 28(2), 193-213",
        "domains": "sleep_quality, sleep_latency, sleep_duration, sleep_efficiency, sleep_disturbances, sleep_medication, daytime_dysfunction",
    },
    "social": {
        "instrument": "UCLA-LS3",
        "full_name": "UCLA Loneliness Scale Version 3",
        "reference": "Russell (1996). Journal of Personality Assessment, 66(1), 20-40",
        "domains": "social_loneliness, emotional_loneliness, perceived_isolation, social_withdrawal, companionship",
    },
    "academic": {
        "instrument": "SSI",
        "full_name": "Student Stress Inventory (Adapted)",
        "reference": "Lakaev (2009). Adapted for Indonesian university context",
        "domains": "academic_pressure, fear_of_failure, thesis_stress, academic_comparison, future_anxiety",
    },
    "self_worth": {
        "instrument": "RSES",
        "full_name": "Rosenberg Self-Esteem Scale",
        "reference": "Rosenberg (1965). Society and the adolescent self-image",
        "domains": "self_worth, self_acceptance, self_competence, comparative_worth, self_respect",
    },
    "substance": {
        "instrument": "AUDIT",
        "full_name": "Alcohol Use Disorders Identification Test",
        "reference": "Saunders et al. (1993). Addiction, 88(6), 791-804",
        "domains": "hazardous_use, dependence_symptoms, harmful_use, coping_drinking",
    },
    "crisis": {
        "instrument": "C-SSRS",
        "full_name": "Columbia Suicide Severity Rating Scale",
        "reference": "Posner et al. (2011). American Journal of Psychiatry, 168(12), 1266-1277",
        "domains": "wish_to_be_dead, suicidal_thoughts, suicidal_intent, suicidal_plan, self_harm, preparatory_behavior",
    },
}


DIMENSION_SCORING_THRESHOLDS: Dict[str, Dict[str, float]] = {
    "depression": {
        "mild": 0.19,
        "moderate": 0.37,
        "severe": 0.56,
        "critical": 0.74,
    },
    "anxiety": {
        "mild": 0.24,
        "moderate": 0.48,
        "severe": 0.71,
        "critical": 0.90,
    },
    "stress": {
        "mild": 0.19,
        "moderate": 0.29,
        "severe": 0.38,
        "critical": 0.60,
    },
    "sleep": {
        "mild": 0.24,
        "moderate": 0.48,
        "severe": 0.71,
        "critical": 0.90,
    },
    "social": {
        "mild": 0.25,
        "moderate": 0.44,
        "severe": 0.63,
        "critical": 0.83,
    },
    "academic": {
        "mild": 0.25,
        "moderate": 0.50,
        "severe": 0.70,
        "critical": 0.85,
    },
    "self_worth": {
        "mild": 0.25,
        "moderate": 0.50,
        "severe": 0.70,
        "critical": 0.85,
    },
    "substance": {
        "mild": 0.20,
        "moderate": 0.40,
        "severe": 0.50,
        "critical": 0.70,
    },
    "crisis": {
        "mild": 0.20,
        "moderate": 0.40,
        "severe": 0.60,
        "critical": 0.80,
    },
}
