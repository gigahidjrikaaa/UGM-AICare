"""Screening dimensions, natural conversation probes, and gap analysis models."""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import Dict, List, Optional


class ScreeningDimension(str, Enum):
    """Mental health dimensions to track through natural conversation."""
    MOOD = "mood"                   # General emotional state
    SLEEP = "sleep"                 # Sleep quality and patterns
    ENERGY = "energy"               # Energy levels, fatigue
    SOCIAL = "social"               # Social connections, isolation
    ACADEMIC = "academic"           # Academic stress, performance
    APPETITE = "appetite"           # Eating patterns (depression indicator)
    CONCENTRATION = "concentration" # Focus, cognitive function
    SELF_WORTH = "self_worth"       # Self-esteem, self-criticism
    ANXIETY = "anxiety"             # Worry, tension, nervousness
    HOPE = "hope"                   # Future outlook, hopelessness


@dataclass
class NaturalProbe:
    """A natural conversation prompt to elicit screening information.

    These are conversational openers that feel genuine, not clinical.
    """
    dimension: ScreeningDimension
    context_triggers: List[str]     # When to use this probe
    probe_variations: List[str]     # Different ways to ask naturally
    follow_up_if_negative: str      # If they share something concerning
    information_goal: str           # What we're trying to learn
    priority: int = 3               # 1-5, higher = more important to fill


NATURAL_PROBES: List[NaturalProbe] = [
    NaturalProbe(
        dimension=ScreeningDimension.MOOD,
        context_triggers=[
            "greeting", "starting_conversation", "how_are_you_response",
            "after_discussing_stress", "transitional_moment",
        ],
        probe_variations=[
            "Gimana kabarnya hari ini? Beneran, bukan basa-basi aja.",
            "Akhir-akhir ini gimana sih rasanya? Lagi oke atau ada yang berat?",
            "Kalau boleh tau, perasaanmu gimana belakangan ini?",
            "Hey, kayaknya kamu lagi banyak pikiran. Mau cerita?",
        ],
        follow_up_if_negative="Makasih udah mau cerita. Itu pasti nggak mudah. Mau elaborasi lebih?",
        information_goal="Understand overall emotional state, detect persistent low mood",
        priority=5,
    ),
    NaturalProbe(
        dimension=ScreeningDimension.SLEEP,
        context_triggers=[
            "mentions_tired", "mentions_night", "academic_stress",
            "after_mood_discussion", "mentions_energy_low",
        ],
        probe_variations=[
            "Btw, tidurnya gimana? Cukup nggak?",
            "Akhir-akhir ini bisa tidur nyenyak nggak?",
            "Jam tidurmu gimana belakangan? Masih cukup reguler nggak?",
            "Kalau malam, biasanya langsung bisa tidur atau suka kebangun?",
        ],
        follow_up_if_negative="Susah tidur tuh emang ganggu banget ya. Biasanya yang bikin susah apa?",
        information_goal="Assess sleep quality, identify insomnia or disturbed sleep patterns",
        priority=4,
    ),
    NaturalProbe(
        dimension=ScreeningDimension.ENERGY,
        context_triggers=[
            "mentions_tired", "academic_stress", "after_sleep_discussion",
            "mentions_unmotivated", "monday_morning",
        ],
        probe_variations=[
            "Gimana energimu belakangan? Masih semangat atau lagi loyo?",
            "Akhir-akhir ini capek-capek terus atau masih ada tenaga?",
            "Kadang aku juga suka ngerasa exhausted. Kamu gimana?",
        ],
        follow_up_if_negative="Capek terus-terusan emang nguras banget. Udah coba istirahat?",
        information_goal="Detect persistent fatigue, distinguish from normal tiredness",
        priority=3,
    ),
    NaturalProbe(
        dimension=ScreeningDimension.SOCIAL,
        context_triggers=[
            "mentions_alone", "weekend_discussion", "relationship_issues",
            "mentions_no_friends", "campus_life_discussion",
        ],
        probe_variations=[
            "Kalau di kampus, biasanya main sama siapa?",
            "Weekend kemarin ngapain? Ada hangout sama temen?",
            "Gimana circle pertemananmu? Masih sering ketemu nggak?",
            "Punya orang yang bisa diajak curhat nggak di sekitarmu?",
        ],
        follow_up_if_negative="Emang nggak mudah sih cari koneksi. Mau cerita lebih?",
        information_goal="Assess social support network, detect isolation patterns",
        priority=4,
    ),
    NaturalProbe(
        dimension=ScreeningDimension.ACADEMIC,
        context_triggers=[
            "mentions_kuliah", "mentions_tugas", "mentions_dosen",
            "exam_period", "thesis_discussion", "grade_discussion",
        ],
        probe_variations=[
            "Gimana kuliahnya? Lancar?",
            "Lagi banyak tugas nggak sekarang?",
            "Semester ini gimana? Ada yang bikin pusing?",
            "Skripsi/tugas akhirnya gimana progressnya?",
        ],
        follow_up_if_negative="Tekanan akademik emang real banget. Yang paling bikin overwhelmed apa?",
        information_goal="Understand academic pressure level, identify specific stressors",
        priority=4,
    ),
    NaturalProbe(
        dimension=ScreeningDimension.APPETITE,
        context_triggers=[
            "deep_mood_discussion", "after_sleep_discussion",
            "mentions_stress_eating", "weight_discussion",
        ],
        probe_variations=[
            "Btw, makan teratur nggak belakangan ini?",
            "Kadang kalau lagi stress, nafsu makan juga ikut kacau ya. Kamu gimana?",
            "Udah makan hari ini?",
        ],
        follow_up_if_negative="Pola makan yang kacau kadang tanda tubuh lagi struggle. Udah berapa lama?",
        information_goal="Detect appetite changes (increase/decrease), eating disorders signs",
        priority=2,
    ),
    NaturalProbe(
        dimension=ScreeningDimension.CONCENTRATION,
        context_triggers=[
            "academic_stress", "mentions_focus_issues",
            "exam_period", "after_sleep_discussion",
        ],
        probe_variations=[
            "Gimana fokusmu belakangan? Masih bisa konsen?",
            "Kadang susah nggak sih konsentrasi pas lagi banyak pikiran?",
            "Kalau lagi belajar, bisa fokus lama atau gampang ke-distract?",
        ],
        follow_up_if_negative="Susah fokus kadang bikin frustasi ya. Udah berapa lama kayak gitu?",
        information_goal="Assess cognitive function, detect concentration difficulties",
        priority=2,
    ),
    NaturalProbe(
        dimension=ScreeningDimension.SELF_WORTH,
        context_triggers=[
            "after_failure_discussion", "comparison_with_others",
            "self_criticism_detected", "imposter_syndrome_hints",
        ],
        probe_variations=[
            "Kamu suka terlalu keras sama diri sendiri nggak sih?",
            "Gimana sih kamu ngeliat diri sendiri belakangan ini?",
            "Kadang kita suka lupa appreciate diri sendiri. Kamu gimana?",
        ],
        follow_up_if_negative="Aku paham perasaan itu. Self-talk negatif emang berat. Boleh cerita lebih?",
        information_goal="Assess self-esteem, detect self-criticism patterns",
        priority=3,
    ),
    NaturalProbe(
        dimension=ScreeningDimension.ANXIETY,
        context_triggers=[
            "mentions_worry", "future_discussion", "uncertainty",
            "exam_period", "decision_making",
        ],
        probe_variations=[
            "Sering overthinking nggak? Biasanya pemicunya apa?",
            "Ada yang bikin khawatir belakangan ini?",
            "Kepalamu sering penuh sama 'what if' nggak?",
            "Gimana caramu handle kalau lagi cemas?",
        ],
        follow_up_if_negative="Khawatir terus-terusan emang melelahkan. Biasanya tentang apa yang paling sering?",
        information_goal="Assess anxiety levels, identify specific worry triggers",
        priority=4,
    ),
    NaturalProbe(
        dimension=ScreeningDimension.HOPE,
        context_triggers=[
            "deep_mood_discussion", "after_negative_disclosure",
            "future_discussion", "mentions_giving_up",
        ],
        probe_variations=[
            "Gimana sih kamu ngeliat masa depanmu?",
            "Ada nggak yang kamu tunggu-tunggu dalam waktu dekat?",
            "Kalau setahun dari sekarang, kamu berharap ada di mana?",
        ],
        follow_up_if_negative=(
            "Aku dengerin. Kalau kamu pernah ngerasa nggak ada harapan, "
            "itu pasti berat banget. Boleh cerita lebih?"
        ),
        information_goal="Assess future outlook, detect hopelessness (suicide risk factor)",
        priority=5,
    ),
]


@dataclass
class DimensionStatus:
    """Status of information we have for a dimension."""
    dimension: ScreeningDimension
    last_assessed: Optional[datetime] = None
    confidence: float = 0.0         # 0-1, how confident we are in our info
    recent_indicators: List[str] = field(default_factory=list)
    needs_update: bool = True
    staleness_days: int = 0


@dataclass
class ScreeningGapAnalysis:
    """Analysis of what information we're missing."""
    user_id: int
    dimension_statuses: Dict[str, DimensionStatus] = field(default_factory=dict)
    priority_gaps: List[ScreeningDimension] = field(default_factory=list)
    suggested_probe: Optional[NaturalProbe] = None
    last_probe_time: Optional[datetime] = None
    probes_this_session: int = 0

    # Affective Discordance (Unified Framework)
    discordance_level: str = "none"  # none, low, medium, high
    discordance_reason: Optional[str] = None
