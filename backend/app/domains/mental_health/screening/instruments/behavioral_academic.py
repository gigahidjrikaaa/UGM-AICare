"""Sleep, social, self-esteem, substance, crisis, and academic stress domains."""
from __future__ import annotations

from typing import List

from .types import InstrumentDomain

# =============================================================================
# PSQI: Pittsburgh Sleep Quality Index
# Reference: Buysse et al. (1989). Psychiatry Research, 28(2), 193-213.
# Indonesian validation: Setyowati & Chung (2020)
# =============================================================================
PSQI_DOMAINS: List[InstrumentDomain] = [
    InstrumentDomain(
        name="sleep_quality",
        description="Subjective sleep quality",
        keywords_en=["sleep badly", "poor sleep", "restless sleep", "good sleep", "peaceful sleep"],
        keywords_id=["tidur nggak nyenyak", "tidur buruk", "tidur gelisah", "tidur nyenyak"],
        weight=1.2,
    ),
    InstrumentDomain(
        name="sleep_latency",
        description="Time to fall asleep",
        keywords_en=["can't fall asleep", "takes long to sleep", "lying awake", "fall asleep quickly"],
        keywords_id=["susah tidur", "lama baru tidur", "berbaring lama", "cepat tidur"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="sleep_duration",
        description="Hours of actual sleep per night",
        keywords_en=["only few hours", "sleep 3 hours", "sleep 4 hours", "enough sleep", "8 hours"],
        keywords_id=["tidur cuma", "jam tidur", "cukup tidur", "kurang tidur"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="sleep_efficiency",
        description="Percentage of time in bed actually sleeping",
        keywords_en=["tossing and turning", "awake in bed", "can't stay asleep", "sleep through"],
        keywords_id=["bolak-balik", "terjaga di kasur", "nggak bisa tidur terus", "tidur pulas"],
        weight=0.9,
    ),
    InstrumentDomain(
        name="sleep_disturbances",
        description="Frequency of sleep problems",
        keywords_en=["wake up at night", "bad dreams", "nightmares", "sleep interrupted"],
        keywords_id=["bangun tengah malam", "mimpi buruk", "tidur terganggu"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="sleep_medication",
        description="Use of sleeping medication",
        keywords_en=["sleeping pills", "medication to sleep", "need pills", "natural sleep"],
        keywords_id=["obat tidur", "minum obat buat tidur", "butuh obat"],
        weight=0.7,
    ),
    InstrumentDomain(
        name="daytime_dysfunction",
        description="Daytime problems due to poor sleep",
        keywords_en=["sleepy during day", "tired all day", "can't stay awake", "nap needed"],
        keywords_id=["ngantuk siang", "capek seharian", "nggak bisa tahan ngantuk"],
        weight=1.1,
    ),
]


# =============================================================================
# UCLA Loneliness Scale (Version 3)
# Reference: Russell (1996). Journal of Personality Assessment, 66(1), 20-40.
# Indonesian validation: Wongpakaran et al. (2020)
# =============================================================================
UCLA_LONELINESS_DOMAINS: List[InstrumentDomain] = [
    InstrumentDomain(
        name="social_loneliness",
        description="Lack of social network and connections",
        keywords_en=["no friends", "alone", "isolated", "nobody to talk to", "no one around"],
        keywords_id=["nggak punya teman", "sendirian", "terisolasi", "nggak ada yang diajak ngobrol"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="emotional_loneliness",
        description="Absence of intimate attachment figure",
        keywords_en=["nobody understands", "no one to confide in", "emotionally alone", "no close friends"],
        keywords_id=["nggak ada yang mengerti", "nggak bisa curhat", "nggak ada yang dekat"],
        weight=1.1,
    ),
    InstrumentDomain(
        name="perceived_isolation",
        description="Feeling left out or excluded",
        keywords_en=["left out", "excluded", "not part of group", "outsider", "don't belong"],
        keywords_id=["dikucilkan", "nggak dilibatkan", "nggak termasuk", "outsider"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="social_withdrawal",
        description="Withdrawing from social situations",
        keywords_en=["stay home", "avoid people", "don't want to go out", "prefer being alone"],
        keywords_id=["di rumah aja", "menghindari orang", "males keluar", "menarik diri"],
        weight=0.9,
    ),
    InstrumentDomain(
        name="companionship",
        description="Having companions and people to be with",
        keywords_en=["have friends", "people to hang out with", "social activities", "good friends"],
        keywords_id=["punya teman", "ada yang diajak jalan", "aktif sosial", "teman baik"],
        weight=1.0,
    ),
]


# =============================================================================
# RSES: Rosenberg Self-Esteem Scale
# Reference: Rosenberg (1965). Society and the adolescent self-image.
# Indonesian validation: Sari & Dahlia (2018)
# =============================================================================
RSES_DOMAINS: List[InstrumentDomain] = [
    InstrumentDomain(
        name="self_worth",
        description="Feeling of personal worth",
        keywords_en=["worthless", "valuable person", "good qualities", "feel important"],
        keywords_id=["nggak berharga", "berharga", "kualitas baik", "penting"],
        weight=1.2,
    ),
    InstrumentDomain(
        name="self_acceptance",
        description="Accepting oneself including flaws",
        keywords_en=["accept myself", "hate myself", "okay with who I am", "self-critical"],
        keywords_id=["terima diri", "benci diri sendiri", "oke dengan diri", "mengkritik diri"],
        weight=1.1,
    ),
    InstrumentDomain(
        name="self_competence",
        description="Feeling capable and competent",
        keywords_en=["can do things", "capable", "useless", "incompetent", "good at things"],
        keywords_id=["bisa melakukan", "mampu", "nggak berguna", "nggak kompeten", "jago"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="comparative_worth",
        description="Comparing self to others",
        keywords_en=["worse than others", "as good as others", "not good enough", "better than"],
        keywords_id=["lebih buruk dari orang lain", "sama baiknya", "nggak cukup baik", "lebih baik dari"],
        weight=0.9,
    ),
    InstrumentDomain(
        name="self_respect",
        description="Respect for oneself",
        keywords_en=["respect myself", "no self-respect", "proud of myself", "ashamed of myself"],
        keywords_id=["menghargai diri", "nggak punya harga diri", "bangga", "malu"],
        weight=1.0,
    ),
]


# =============================================================================
# AUDIT: Alcohol Use Disorders Identification Test
# Reference: Saunders et al. (1993). Addiction, 88(6), 791-804.
# Indonesian validation: Noegroho et al. (2009)
# =============================================================================
AUDIT_DOMAINS: List[InstrumentDomain] = [
    InstrumentDomain(
        name="hazardous_use",
        description="Frequency and quantity of alcohol use",
        keywords_en=["drink often", "drink a lot", "how much alcohol", "drinking daily", "heavy drinking"],
        keywords_id=["sering minum", "minum banyak", "mabuk", "minum tiap hari"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="dependence_symptoms",
        description="Signs of alcohol dependence",
        keywords_en=["need to drink", "can't stop drinking", "drink in morning", "withdrawal", "craving"],
        keywords_id=["butuh minum", "nggak bisa berhenti", "minum pagi", "sakau"],
        weight=1.3,
    ),
    InstrumentDomain(
        name="harmful_use",
        description="Problems caused by alcohol use",
        keywords_en=["problems from drinking", "regret drinking", "hurt someone drunk", "blackout"],
        keywords_id=["masalah karena minum", "menyesal minum", "lupa saat mabuk"],
        weight=1.2,
    ),
    InstrumentDomain(
        name="coping_drinking",
        description="Using alcohol to cope with stress or emotions",
        keywords_en=["drink to forget", "drink to relax", "drink when stressed", "drink to cope"],
        keywords_id=["minum untuk lupa", "minum biar tenang", "minum saat stres"],
        weight=1.1,
    ),
]


# =============================================================================
# C-SSRS: Columbia Suicide Severity Rating Scale
# Reference: Posner et al. (2011). American Journal of Psychiatry, 168(12), 1266-1277.
# =============================================================================
CSSRS_DOMAINS: List[InstrumentDomain] = [
    InstrumentDomain(
        name="wish_to_be_dead",
        description="Wish to be dead or not alive anymore",
        keywords_en=["wish I was dead", "better if I wasn't here", "want to not exist", "tired of living"],
        keywords_id=["ingin mati", "lebih baik nggak ada", "capek hidup", "mau hilang"],
        weight=2.0,
    ),
    InstrumentDomain(
        name="suicidal_thoughts",
        description="General non-specific suicidal thoughts",
        keywords_en=["kill myself", "end my life", "suicidal", "suicide", "want to die"],
        keywords_id=["bunuh diri", "mengakhiri hidup", "mau mati"],
        weight=2.5,
    ),
    InstrumentDomain(
        name="suicidal_intent",
        description="Suicidal thoughts with intent but no plan",
        keywords_en=["going to do it", "planning to die", "made up my mind", "decided to"],
        keywords_id=["akan melakukan", "sudah memutuskan", "sudah mantap"],
        weight=3.0,
    ),
    InstrumentDomain(
        name="suicidal_plan",
        description="Suicidal thoughts with specific plan",
        keywords_en=["how I'll do it", "method", "plan to", "when I'll", "specific way"],
        keywords_id=["caranya", "metode", "rencana", "kapan aku akan"],
        weight=3.5,
    ),
    InstrumentDomain(
        name="self_harm",
        description="Non-suicidal self-injury",
        keywords_en=["cutting", "hurt myself", "self-harm", "burning myself", "hitting myself"],
        keywords_id=["menyayat", "menyakiti diri", "self-harm", "membakar diri", "memukul diri"],
        weight=2.0,
    ),
    InstrumentDomain(
        name="preparatory_behavior",
        description="Preparations for suicide attempt",
        keywords_en=["saying goodbye", "giving away things", "writing note", "preparations"],
        keywords_id=["pamit", "memberikan barang", "menulis surat", "persiapan"],
        weight=3.0,
    ),
]


# =============================================================================
# Academic Stress (University-Specific)
# Reference: Student Stress Inventory (SSI) by Lakaev (2009)
# =============================================================================
ACADEMIC_STRESS_DOMAINS: List[InstrumentDomain] = [
    InstrumentDomain(
        name="academic_pressure",
        description="Pressure from academic demands",
        keywords_en=["too much work", "deadlines", "assignments", "exams", "overwhelmed by school"],
        keywords_id=["terlalu banyak tugas", "deadline", "ujian", "kewalahan kuliah"],
        weight=1.0,
    ),
    InstrumentDomain(
        name="fear_of_failure",
        description="Fear of academic failure",
        keywords_en=["afraid to fail", "fail exam", "drop out", "not graduate", "low grades"],
        keywords_id=["takut gagal", "gagal ujian", "DO", "nggak lulus", "nilai jelek", "IPK turun"],
        weight=1.1,
    ),
    InstrumentDomain(
        name="thesis_stress",
        description="Stress related to thesis/dissertation",
        keywords_en=["thesis stuck", "can't finish thesis", "advisor problems", "thesis deadline"],
        keywords_id=["skripsi macet", "nggak bisa selesaikan skripsi", "dosen pembimbing", "TA"],
        weight=1.2,
    ),
    InstrumentDomain(
        name="academic_comparison",
        description="Comparing academic performance with peers",
        keywords_en=["everyone does better", "behind classmates", "not smart enough", "others succeed"],
        keywords_id=["orang lain lebih baik", "ketinggalan teman", "nggak pintar", "teman sukses"],
        weight=0.9,
    ),
    InstrumentDomain(
        name="future_anxiety",
        description="Anxiety about future career after graduation",
        keywords_en=["job after graduation", "no future", "unemployed", "career anxiety", "what next"],
        keywords_id=["kerja setelah lulus", "nggak ada masa depan", "pengangguran", "karir"],
        weight=1.0,
    ),
]
