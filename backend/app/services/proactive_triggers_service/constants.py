"""Trigger thresholds and Indonesian message copy for proactive triggers."""
from __future__ import annotations

NUDGE_INACTIVITY_DAYS_MIN = 7
NUDGE_INACTIVITY_DAYS_MAX = 30
NUDGE_COOLDOWN_DAYS = 7
QUESTS_READY_COOLDOWN_DAYS = 3
QUESTS_ACTIVE_WINDOW_DAYS = 14
FOLLOWUP_DELAY_DAYS = 3
FOLLOWUP_COOLDOWN_DAYS = 7
GLOBAL_CAP_HOURS = 48

NO_ACTIVITY_NUDGE_TEXT = (
    "Hei, lama nggak ketemu 🌿\n\n"
    "Sudah beberapa hari sejak terakhir kali kita ngobrol. Tidak apa-apa — "
    "hidup mahasiswa sibuk. Kalau mau cerita apa pun (atau cuma mau bilang "
    "hi), aku di sini.\n\n"
    "Kalau sedang darurat: SEJIWA 119 tekan 8 (gratis, 24 jam) atau Crisis "
    "Centre UGM 0851-0111-0800."
)

QUESTS_READY_TEXT = (
    "Misi harian hari ini sudah tersedia 🎮\n\n"
    "Selesaikan sebelum tengah malam biar streak kamu tetap jalan. "
    "Buka menu Quest untuk mulai."
)

SCREENING_FOLLOWUP_TEXT = (
    "Beberapa hari lalu kamu mengisi {instrument} 🌿\n\n"
    "Gimana perasaanmu sejak itu? Kalau mau, kita bisa ngobrol di sini — "
    "atau kamu bisa mengisi ulang instrumen di menu Wawasan untuk melihat "
    "perkembanganmu.\n\n"
    "Kalau ada yang terasa berat, konselor kampus siap membantu: buka menu "
    "Appointment untuk menjadwalkan sesi."
)
