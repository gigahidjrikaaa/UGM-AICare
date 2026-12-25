"""Synthetic seed data fixtures for admin testing endpoints."""
from __future__ import annotations

from datetime import date, timedelta
import random
from typing import Dict

STUDENT_NAMES = [
    "Budi Santoso",
    "Dewi Lestari",
    "Andi Pratama",
    "Siti Rahayu",
    "Rizky Aditya",
    "Putri Wulandari",
    "Muhammad Faisal",
    "Ayu Kusuma",
    "Dimas Nugroho",
    "Intan Permata",
]

COUNSELOR_DATA = [
    {
        "name": "Dr. Sinta Dewi, M.Psi., Psikolog",
        "specialization": "Clinical Psychology - Anxiety & Depression",
        "bio": "Dr. Sinta adalah psikolog klinis berpengalaman dengan fokus pada gangguan kecemasan dan depresi pada mahasiswa. Beliau telah menangani lebih dari 500 klien selama 12 tahun karirnya di UGM.",
        "education": {
            "degrees": [
                {"degree": "S.Psi", "institution": "Universitas Gadjah Mada", "year": 2008},
                {"degree": "M.Psi (Psikologi Klinis)", "institution": "Universitas Indonesia", "year": 2012},
                {"degree": "Dr. (Psikologi)", "institution": "Universitas Gadjah Mada", "year": 2018},
            ]
        },
        "certifications": {
            "items": [
                "Surat Izin Praktik Psikolog (SIPP)",
                "Certified CBT Practitioner - Beck Institute",
                "Trauma-Informed Care Specialist",
                "Member of HIMPSI Yogyakarta",
            ]
        },
        "years_of_experience": 12,
        "languages": {"spoken": ["Indonesian", "English", "Javanese"]},
        "availability_schedule": {
            "Monday": ["08:00-12:00", "13:00-16:00"],
            "Tuesday": ["09:00-12:00", "14:00-17:00"],
            "Wednesday": ["08:00-12:00"],
            "Thursday": ["09:00-12:00", "13:00-15:00"],
            "Friday": ["08:00-11:00"],
        },
        "consultation_fee": 150000.0,
        "rating": 4.9,
        "total_reviews": 127,
    },
    {
        "name": "Pak Arif Wibowo, M.Psi., Psikolog",
        "specialization": "Educational Psychology - Academic Stress",
        "bio": "Pak Arif berfokus pada psikologi pendidikan dan membantu mahasiswa mengatasi stres akademik, burnout, dan masalah motivasi belajar. Pendekatan beliau ramah dan solution-focused.",
        "education": {
            "degrees": [
                {"degree": "S.Psi", "institution": "Universitas Airlangga", "year": 2010},
                {"degree": "M.Psi (Psikologi Pendidikan)", "institution": "Universitas Gadjah Mada", "year": 2014},
            ]
        },
        "certifications": {
            "items": [
                "Surat Izin Praktik Psikolog (SIPP)",
                "Solution-Focused Brief Therapy Practitioner",
                "Academic Coaching Specialist",
                "Member of Asosiasi Psikologi Pendidikan Indonesia",
            ]
        },
        "years_of_experience": 8,
        "languages": {"spoken": ["Indonesian", "English"]},
        "availability_schedule": {
            "Monday": ["13:00-17:00"],
            "Tuesday": ["08:00-12:00", "13:00-16:00"],
            "Wednesday": ["13:00-17:00"],
            "Thursday": ["08:00-12:00"],
            "Friday": ["09:00-12:00", "13:00-15:00"],
        },
        "consultation_fee": 100000.0,
        "rating": 4.7,
        "total_reviews": 89,
    },
    {
        "name": "Ibu Ratna Sari, M.Psi., Psikolog",
        "specialization": "Counseling Psychology - Crisis Intervention",
        "bio": "Ibu Ratna adalah spesialis intervensi krisis dengan pengalaman menangani kasus darurat kesehatan mental. Beliau available untuk konsultasi urgent dan memiliki pendekatan yang warm dan supportive.",
        "education": {
            "degrees": [
                {"degree": "S.Psi", "institution": "Universitas Gadjah Mada", "year": 2005},
                {"degree": "M.Psi (Psikologi Konseling)", "institution": "Universitas Gadjah Mada", "year": 2009},
            ]
        },
        "certifications": {
            "items": [
                "Surat Izin Praktik Psikolog (SIPP)",
                "Crisis Intervention Specialist - IASP",
                "Suicide Prevention Gatekeeper",
                "Dialectical Behavior Therapy (DBT) Trained",
                "Member of HIMPSI DIY",
            ]
        },
        "years_of_experience": 15,
        "languages": {"spoken": ["Indonesian", "Javanese", "English"]},
        "availability_schedule": {
            "Monday": ["08:00-12:00", "13:00-17:00"],
            "Tuesday": ["08:00-12:00", "13:00-17:00"],
            "Wednesday": ["08:00-12:00", "13:00-17:00"],
            "Thursday": ["08:00-12:00", "13:00-17:00"],
            "Friday": ["08:00-12:00"],
        },
        "consultation_fee": 0.0,
        "rating": 4.8,
        "total_reviews": 156,
    },
]

ADMIN_NAMES = ["Admin Kesehatan Mental UGM", "Koordinator Layanan Konseling"]

MAJORS = [
    "Psikologi",
    "Teknik Informatika",
    "Kedokteran",
    "Hukum",
    "Ekonomi",
    "Teknik Sipil",
    "Filsafat",
    "Sastra Inggris",
]
CITIES = [
    "Yogyakarta",
    "Jakarta",
    "Sleman",
    "Bantul",
    "Surabaya",
    "Bandung",
    "Semarang",
    "Malang",
]

SCREENING_DIMENSIONS = [
    "depression",
    "anxiety",
    "stress",
    "sleep",
    "social",
    "academic",
    "self_worth",
    "substance",
    "crisis",
]

SCREENING_SCORE_RANGES: Dict[str, tuple[float, float]] = {
    "none": (0.03, 0.18),
    "mild": (0.20, 0.36),
    "moderate": (0.38, 0.55),
    "severe": (0.58, 0.74),
    "critical": (0.80, 0.95),
}


def random_birth_date(start_year: int = 1995, end_year: int = 2005) -> date:
    """Return a random birth date between Jan 1 of start_year and Dec 31 of end_year."""
    start_date = date(start_year, 1, 1)
    end_date = date(end_year, 12, 31)
    days_between_dates = (end_date - start_date).days
    return start_date + timedelta(days=random.randrange(days_between_dates))
