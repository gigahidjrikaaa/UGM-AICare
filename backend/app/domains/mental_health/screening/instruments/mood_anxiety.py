"""Mood, anxiety, and stress psychological instrument domains (PHQ-9, GAD-7, DASS-21)."""
from __future__ import annotations

from typing import List

from .types import InstrumentDomain

# =============================================================================
# PHQ-9: Patient Health Questionnaire-9 (Depression)
# Reference: Kroenke et al. (2001). Journal of General Internal Medicine, 16(9), 606-613.
# Indonesian validation: Kuntjoro et al. (2014)
# =============================================================================
PHQ9_DOMAINS: List[InstrumentDomain] = [
    InstrumentDomain(
        name="anhedonia",
        description="Little interest or pleasure in doing things",
        keywords_en=["no interest", "don't enjoy", "nothing fun", "lost passion", "bored with everything"],
        keywords_id=["nggak ada minat", "tidak menikmati", "bosan", "males", "nggak semangat"],
        weight=1.2,
    ),
    InstrumentDomain(
        name="depressed_mood",
        description="Feeling down, depressed, or hopeless",
        keywords_en=["sad", "depressed", "hopeless", "empty", "down", "blue", "miserable"],
        keywords_id=["sedih", "murung", "putus asa", "kosong", "galau", "nggak ada harapan"],
        weight=1.2,
    ),
    InstrumentDomain(
        name="sleep_disturbance",
        description="Trouble falling or staying asleep, or sleeping too much",
        keywords_en=["can't sleep", "insomnia", "sleeping too much", "wake up at night", "tired"],
        keywords_id=["susah tidur", "insomnia", "kebanyakan tidur", "bangun tengah malam", "lelah"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="fatigue",
        description="Feeling tired or having little energy",
        keywords_en=["tired", "exhausted", "no energy", "drained", "fatigue", "weak"],
        keywords_id=["capek", "lelah", "nggak ada tenaga", "lemes", "loyo"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="appetite_change",
        description="Poor appetite or overeating",
        keywords_en=["not hungry", "lost appetite", "eating too much", "comfort eating", "no appetite"],
        keywords_id=["nggak nafsu makan", "makan berlebihan", "nggak mau makan", "makan terus"],
        weight=0.8,
    ),
    InstrumentDomain(
        name="worthlessness",
        description="Feeling bad about yourself, or that you are a failure",
        keywords_en=["worthless", "failure", "let everyone down", "hate myself", "useless", "burden"],
        keywords_id=["nggak berguna", "gagal", "mengecewakan", "benci diri sendiri", "beban"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="concentration",
        description="Trouble concentrating on things, such as reading or watching TV",
        keywords_en=["can't concentrate", "distracted", "can't focus", "mind wanders", "foggy"],
        keywords_id=["susah konsentrasi", "nggak fokus", "pikiran kemana-mana", "blank"],
        weight=0.8,
    ),
    InstrumentDomain(
        name="psychomotor",
        description="Moving or speaking slowly, or being fidgety/restless",
        keywords_en=["moving slowly", "restless", "can't sit still", "sluggish", "agitated"],
        keywords_id=["gerak lambat", "gelisah", "nggak bisa diam", "lamban"],
        weight=0.7,
    ),
    InstrumentDomain(
        name="suicidal_ideation",
        description="Thoughts of self-harm or being better off dead",
        keywords_en=["want to die", "better off dead", "kill myself", "suicidal", "end it all", "self-harm"],
        keywords_id=["ingin mati", "lebih baik mati", "bunuh diri", "menyakiti diri"],
        weight=2.0,
    ),
]


# =============================================================================
# GAD-7: Generalized Anxiety Disorder-7
# Reference: Spitzer et al. (2006). Archives of Internal Medicine, 166(10), 1092-1097.
# Indonesian validation: Aryani et al. (2017)
# =============================================================================
GAD7_DOMAINS: List[InstrumentDomain] = [
    InstrumentDomain(
        name="nervous",
        description="Feeling nervous, anxious, or on edge",
        keywords_en=["nervous", "anxious", "on edge", "tense", "uneasy", "jittery"],
        keywords_id=["gugup", "cemas", "tegang", "nggak tenang", "was-was"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="uncontrollable_worry",
        description="Not being able to stop or control worrying",
        keywords_en=["can't stop worrying", "overthinking", "mind racing", "constant worry"],
        keywords_id=["nggak bisa berhenti khawatir", "kepikiran terus", "pikiran nggak bisa berhenti"],
        weight=1.2,
    ),
    InstrumentDomain(
        name="excessive_worry",
        description="Worrying too much about different things",
        keywords_en=["worry about everything", "anxious about many things", "worried all the time"],
        keywords_id=["khawatir berlebihan", "cemas banyak hal", "khawatir terus"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="trouble_relaxing",
        description="Trouble relaxing",
        keywords_en=["can't relax", "always tense", "wound up", "can't unwind"],
        keywords_id=["nggak bisa santai", "tegang terus", "nggak bisa rileks"],
        weight=0.9,
    ),
    InstrumentDomain(
        name="restlessness",
        description="Being so restless that it's hard to sit still",
        keywords_en=["restless", "fidgety", "can't sit still", "need to move"],
        keywords_id=["gelisah", "nggak bisa diam", "resah"],
        weight=0.9,
    ),
    InstrumentDomain(
        name="irritability",
        description="Becoming easily annoyed or irritable",
        keywords_en=["irritable", "easily annoyed", "snappy", "short-tempered", "frustrated"],
        keywords_id=["mudah kesal", "gampang marah", "sensitif", "jengkel"],
        weight=0.8,
    ),
    InstrumentDomain(
        name="fear_of_awful",
        description="Feeling afraid as if something awful might happen",
        keywords_en=["something bad will happen", "doom", "dread", "fear of the worst", "panic"],
        keywords_id=["takut sesuatu buruk terjadi", "firasat buruk", "panik", "ngeri"],
        weight=1.1,
    ),
]


# =============================================================================
# DASS-21 Stress Subscale
# Reference: Lovibond & Lovibond (1995). Behaviour Research and Therapy, 33(3), 335-343.
# Indonesian validation: Damanik (2006)
# =============================================================================
DASS21_STRESS_DOMAINS: List[InstrumentDomain] = [
    InstrumentDomain(
        name="difficulty_relaxing",
        description="Found it hard to wind down or relax",
        keywords_en=["can't wind down", "always on", "can't switch off", "wound up"],
        keywords_id=["susah rileks", "nggak bisa tenang", "tegang terus"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="nervous_energy",
        description="Tended to over-react to situations",
        keywords_en=["overreact", "blown out of proportion", "explosive", "dramatic reaction"],
        keywords_id=["reaksi berlebihan", "terlalu sensitif", "meledak-ledak"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="agitation",
        description="Felt that I was using a lot of nervous energy",
        keywords_en=["on edge", "keyed up", "exhausted from stress", "drained"],
        keywords_id=["tegang", "energi habis karena stres", "terkuras"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="irritable_overreactive",
        description="Found myself getting agitated easily",
        keywords_en=["easily agitated", "quick to anger", "short fuse", "snap easily"],
        keywords_id=["mudah tersulut", "cepat marah", "gampang kesal"],
        weight=0.9,
    ),
    InstrumentDomain(
        name="impatience",
        description="Found it difficult to tolerate delays",
        keywords_en=["impatient", "can't wait", "frustrated by delays", "rushing"],
        keywords_id=["nggak sabar", "frustasi nunggu", "terburu-buru"],
        weight=0.8,
    ),
    InstrumentDomain(
        name="overwhelm",
        description="Felt I was close to breaking point",
        keywords_en=["overwhelmed", "breaking point", "can't cope", "too much", "burnout"],
        keywords_id=["kewalahan", "nggak kuat lagi", "terlalu banyak", "burnout"],
        weight=1.2,
    ),
    InstrumentDomain(
        name="intolerance",
        description="Was intolerant of anything that kept me from getting on with what I was doing",
        keywords_en=["frustrated by interruptions", "can't handle distractions", "need everything perfect"],
        keywords_id=["frustasi diganggu", "nggak tahan gangguan", "harus sempurna"],
        weight=0.8,
    ),
]
