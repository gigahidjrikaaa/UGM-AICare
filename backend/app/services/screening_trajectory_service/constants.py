"""Constants, risk ladder mappings, and check-in copy for trajectory detection."""
from __future__ import annotations

from typing import Dict

WINDOW_DAYS = 90
MIN_POINTS = 4
#: Newer-half mean minus older-half mean (on the 0-4 risk scale) that counts
#: as a meaningful deterioration.
DELTA_THRESHOLD = 0.5
#: Least-squares slope (risk levels per week) that counts as deterioration.
SLOPE_THRESHOLD_PER_WEEK = 0.35
ALERT_COOLDOWN_DAYS = 7
#: Same anti-spam cap as plan follow-ups: one proactive contact per window.
PROACTIVE_CAP_DAYS = 2

RISK_LEVEL_VALUES: Dict[str, float] = {
    "none": 0.0,
    "mild": 1.0,
    "moderate": 2.0,
    "severe": 3.0,
    "critical": 4.0,
}

TRAJECTORY_CHECKIN_TEXT = (
    "Hei, aku Aika 🌿\n\n"
    "Melihat pola beberapa percakapan terakhirmu, sepertinya bebannya lagi "
    "terasa lebih berat beberapa hari ini. Tidak apa-apa merasa seperti itu — "
    "dan kamu tidak sendiri.\n\n"
    "Kalau mau cerita, aku di sini. Kalau butuh dukungan manusia, kamu bisa "
    "menjadwalkan sesi dengan konselor kampus lewat menu Appointment.\n\n"
    "Kalau sedang darurat: SEJIWA 119 tekan 8 (gratis, 24 jam) atau Crisis "
    "Centre UGM 0851-0111-0800."
)
