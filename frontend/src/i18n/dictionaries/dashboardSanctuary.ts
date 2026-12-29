export const dashboardSanctuaryEn = {
  // Loading & error states
  'dashboard.error.title': 'Unable to load your dashboard',
  'dashboard.error.retry': 'Try again',
  'dashboard.error.resources': 'Open campus resources',
  'dashboard.loading.label': 'Loading your daily sanctuary',

  // Hero banner
  'dashboard.hero.title': 'Talk with Aika',
  'dashboard.hero.subtitle': 'Your AI companion is ready to listen and support you, {name}.',
  'dashboard.hero.proactive_one': 'Aika has 1 new note for you',
  'dashboard.hero.proactive_many': 'Aika has {count} new notes for you',
  'dashboard.hero.cta': 'Open Aika chat',

  // KPI cards
  'dashboard.kpi.section_label': 'Daily wellness summary',
  'dashboard.kpi.current_streak': 'Current streak',
  'dashboard.kpi.personal_best': 'Personal best',
  'dashboard.kpi.day': 'day',
  'dashboard.kpi.days': 'days',
  'dashboard.kpi.streak_active': 'Keep your steady pace.',
  'dashboard.kpi.streak_empty': 'Check in today to begin.',
  'dashboard.kpi.best_active': 'Longest check-in run so far.',
  'dashboard.kpi.best_empty': 'Build consistency day by day.',
  'dashboard.kpi.wellness_trend': 'Wellness trend',
  'dashboard.kpi.wellness_basis': 'From recent check-ins',
  'dashboard.kpi.wellness_rested': 'Rested',
  'dashboard.kpi.wellness_steady': 'Steady',
  'dashboard.kpi.wellness_strained': 'Strained',
  'dashboard.kpi.wellness_support': 'Needs care',
  'dashboard.kpi.badges': 'Milestones earned',
  'dashboard.kpi.badge_one': 'badge',
  'dashboard.kpi.badge_many': 'badges',
  'dashboard.kpi.badges_active': 'Small steps add up.',
  'dashboard.kpi.badges_empty': 'Complete a check-in to start.',

  // Journal widget
  'dashboard.journal.title': "Today's journal",
  'dashboard.journal.done': 'Logged for today',
  'dashboard.journal.pending': 'Space is open',
  'dashboard.journal.error_title': 'Unable to load journal summary',
  'dashboard.journal.retry': 'Retry',
  'dashboard.journal.open': 'Open journal',
  'dashboard.journal.write': 'Write reflection',
  'dashboard.journal.stat_streak': 'Streak',
  'dashboard.journal.stat_month': 'Month',
  'dashboard.journal.stat_state': 'State',

  // Support hub
  'dashboard.support.title': 'What would help right now?',
  'dashboard.support.subtitle':
    'Choose a quiet path that fits your energy: scheduled counseling, peer support, or campus help contacts.',
  'dashboard.support.action_book': 'Book counseling',
  'dashboard.support.action_book_desc': 'Reserve a session with the GMC UGM team.',
  'dashboard.support.action_peer': 'Peer support & messages',
  'dashboard.support.action_peer_desc': 'Talk with a trained peer supporter or counselor.',
  'dashboard.support.action_safety': 'Help & safety directory',
  'dashboard.support.action_safety_desc': 'Find verified crisis lines and grounding guides.',
  'dashboard.support.action_cta': 'Open',
  'dashboard.support.crisis_prompt': 'Need immediate support?',
  'dashboard.support.crisis_all': 'All crisis contacts',

  // Next check-in header (legacy export)
  'dashboard.checkin.title': 'Ready for your next check-in, {name}?',
  'dashboard.checkin.subtitle':
    'Aika is available anytime. Start a short session to sort through what is on your mind.',
  'dashboard.checkin.cta_aika': 'Open Aika chat',
  'dashboard.checkin.cta_journal': 'Log a reflection',

  // Appointments & activity
  'dashboard.appointments.title': 'Upcoming appointments',
  'dashboard.appointments.book': 'Book session',
  'dashboard.appointments.empty_title': 'No upcoming sessions scheduled.',
  'dashboard.appointments.empty_desc':
    'Whenever you want human guidance, you can reserve a slot with GMC UGM.',
  'dashboard.appointments.default_title': 'Counseling session',
  'dashboard.activity.title': 'Recent activity',
  'dashboard.activity.subtitle': 'A quiet log of your check-ins this week.',
  'dashboard.activity.view_profile': 'Open profile',
  'dashboard.activity.empty': 'No activity yet. Begin with a reflection or conversation.',
  'dashboard.achievements.title': 'Achievements',
  'dashboard.achievements.count': 'You have earned {count} {unit}.',
  'dashboard.achievements.loading': 'Loading your milestones...',
  'dashboard.achievements.latest': 'Latest milestone {date}',
  'dashboard.achievements.cta': 'View achievements',
  'dashboard.focus.title': 'Focus for today',
  'dashboard.focus.empty':
    'Set one gentle intention for today. A short check-in is enough.',
  'dashboard.focus.cadence': 'Preferred check-in cadence',
  'dashboard.focus.cadence_unset': 'Not set yet',
  'dashboard.focus.note': 'Support team note',
  'dashboard.focus.note_unset':
    'Add a note on your profile to share what helps you most.',
  'dashboard.focus.sync_hint': 'Updates automatically from your profile and check-ins.',

  // QuestHud & CareQuest
  'quests.hud.loading': 'Loading quest progress...',
  'quests.hud.label': 'Harmony tracker',
  'quests.hud.streak': 'Streak',
  'quests.hud.longest': 'Longest streak {count}d',
  'quests.hud.waiting_one': '{count} quest waiting',
  'quests.hud.waiting_many': '{count} quests waiting',
  'quests.hud.none_active': 'No active quests',
  'quests.hud.harmony_tip':
    'Harmony: emotional balance and daily progress built through steady check-ins.',
  'quests.hud.joy_tip':
    'JOY: positive energy collected from completed quests and grounding moments.',
  'quests.hud.care_tip':
    'CARE: support reserve available during Compassion Mode and peer activities.',
  'carequest.progress_label': 'Progress',
  'carequest.locked_hint': 'Complete previous quests',
  'carequest.completed': 'Completed',
  'carequest.start_quest': 'Start quest',
  'carequest.xp_unit': 'XP',
} as const;

export const dashboardSanctuaryId: Record<keyof typeof dashboardSanctuaryEn, string> = {
  // Loading & error states
  'dashboard.error.title': 'Tidak dapat memuat dasbor kamu',
  'dashboard.error.retry': 'Coba lagi',
  'dashboard.error.resources': 'Buka sumber daya kampus',
  'dashboard.loading.label': 'Memuat ruang harianmu',

  // Hero banner
  'dashboard.hero.title': 'Bicara dengan Aika',
  'dashboard.hero.subtitle': 'Pendamping AI-mu siap mendengarkan dan menemani hari ini, {name}.',
  'dashboard.hero.proactive_one': 'Aika punya 1 pesan baru untukmu',
  'dashboard.hero.proactive_many': 'Aika punya {count} pesan baru untukmu',
  'dashboard.hero.cta': 'Buka chat Aika',

  // KPI cards
  'dashboard.kpi.section_label': 'Ringkasan harian',
  'dashboard.kpi.current_streak': 'Streak saat ini',
  'dashboard.kpi.personal_best': 'Rekor terbaik',
  'dashboard.kpi.day': 'hari',
  'dashboard.kpi.days': 'hari',
  'dashboard.kpi.streak_active': 'Pertahankan ritme tenangmu.',
  'dashboard.kpi.streak_empty': 'Check-in hari ini untuk mulai.',
  'dashboard.kpi.best_active': 'Rangkaian check-in terpanjangmu.',
  'dashboard.kpi.best_empty': 'Bangun kebiasaan pelan-pelan.',
  'dashboard.kpi.wellness_trend': 'Tren kesejahteraan',
  'dashboard.kpi.wellness_basis': 'Dari check-in terakhir',
  'dashboard.kpi.wellness_rested': 'Tenang',
  'dashboard.kpi.wellness_steady': 'Stabil',
  'dashboard.kpi.wellness_strained': 'Tegang',
  'dashboard.kpi.wellness_support': 'Butuh perhatian',
  'dashboard.kpi.badges': 'Pencapaian',
  'dashboard.kpi.badge_one': 'lencana',
  'dashboard.kpi.badge_many': 'lencana',
  'dashboard.kpi.badges_active': 'Langkah kecil terus berarti.',
  'dashboard.kpi.badges_empty': 'Selesaikan satu check-in untuk mulai.',

  // Journal widget
  'dashboard.journal.title': 'Jurnal hari ini',
  'dashboard.journal.done': 'Sudah ditulis',
  'dashboard.journal.pending': 'Ruang terbuka',
  'dashboard.journal.error_title': 'Tidak dapat memuat ringkasan jurnal',
  'dashboard.journal.retry': 'Coba lagi',
  'dashboard.journal.open': 'Buka jurnal',
  'dashboard.journal.write': 'Tulis refleksi',
  'dashboard.journal.stat_streak': 'Streak',
  'dashboard.journal.stat_month': 'Bulan ini',
  'dashboard.journal.stat_state': 'Kondisi',

  // Support hub
  'dashboard.support.title': 'Apa yang kamu butuhkan sekarang?',
  'dashboard.support.subtitle':
    'Pilih jalur yang sesuai energimu: jadwal konseling, dukungan sebaya, atau direktori kontak kampus.',
  'dashboard.support.action_book': 'Jadwalkan konseling',
  'dashboard.support.action_book_desc': 'Pesan sesi bersama tim GMC UGM.',
  'dashboard.support.action_peer': 'Dukungan sebaya & pesan',
  'dashboard.support.action_peer_desc': 'Ngobrol dengan pendamping sebaya atau konselor.',
  'dashboard.support.action_safety': 'Bantuan & keamanan',
  'dashboard.support.action_safety_desc': 'Temukan kontak darurat resmi dan panduan grounding.',
  'dashboard.support.action_cta': 'Buka',
  'dashboard.support.crisis_prompt': 'Butuh bantuan segera?',
  'dashboard.support.crisis_all': 'Semua kontak darurat',

  // Next check-in header (legacy export)
  'dashboard.checkin.title': 'Siap untuk check-in berikutnya, {name}?',
  'dashboard.checkin.subtitle':
    'Aika selalu siap menemani. Mulai sesi singkat untuk merapikan isi pikiranmu.',
  'dashboard.checkin.cta_aika': 'Buka chat Aika',
  'dashboard.checkin.cta_journal': 'Tulis refleksi',

  // Appointments & activity
  'dashboard.appointments.title': 'Jadwal mendatang',
  'dashboard.appointments.book': 'Atur jadwal',
  'dashboard.appointments.empty_title': 'Belum ada jadwal konseling.',
  'dashboard.appointments.empty_desc':
    'Kapan pun kamu butuh pendampingan langsung, kamu bisa memesan sesi di GMC UGM.',
  'dashboard.appointments.default_title': 'Sesi konseling',
  'dashboard.activity.title': 'Aktivitas terbaru',
  'dashboard.activity.subtitle': 'Catatan singkat langkahmu minggu ini.',
  'dashboard.activity.view_profile': 'Buka profil',
  'dashboard.activity.empty': 'Belum ada aktivitas. Mulai dari refleksi atau percakapan.',
  'dashboard.achievements.title': 'Pencapaian',
  'dashboard.achievements.count': 'Kamu sudah mengumpulkan {count} {unit}.',
  'dashboard.achievements.loading': 'Memuat pencapaianmu...',
  'dashboard.achievements.latest': 'Lencana terbaru {date}',
  'dashboard.achievements.cta': 'Lihat pencapaian',
  'dashboard.focus.title': 'Fokus hari ini',
  'dashboard.focus.empty':
    'Tetapkan satu niat ringan hari ini. Check-in singkat sudah cukup.',
  'dashboard.focus.cadence': 'Ritme check-in pilihan',
  'dashboard.focus.cadence_unset': 'Belum diatur',
  'dashboard.focus.note': 'Catatan tim pendamping',
  'dashboard.focus.note_unset':
    'Tambahkan catatan di profil untuk memberi tahu apa yang paling membantumu.',
  'dashboard.focus.sync_hint': 'Diperbarui otomatis dari profil dan check-in kamu.',

  // QuestHud & CareQuest
  'quests.hud.loading': 'Memuat progres quest...',
  'quests.hud.label': 'Pelacak Harmony',
  'quests.hud.streak': 'Streak',
  'quests.hud.longest': 'Streak terpanjang {count} hari',
  'quests.hud.waiting_one': '{count} quest menunggu',
  'quests.hud.waiting_many': '{count} quest menunggu',
  'quests.hud.none_active': 'Tidak ada quest aktif',
  'quests.hud.harmony_tip':
    'Harmony: keseimbangan emosional dan kemajuan harian dari check-in rutin.',
  'quests.hud.joy_tip':
    'JOY: energi positif yang dikumpulkan dari quest dan momen grounding.',
  'quests.hud.care_tip':
    'CARE: cadangan dukungan untuk Mode Belas Kasih dan aktivitas kolaboratif.',
  'carequest.progress_label': 'Progres',
  'carequest.locked_hint': 'Selesaikan quest sebelumnya',
  'carequest.completed': 'Selesai',
  'carequest.start_quest': 'Mulai quest',
  'carequest.xp_unit': 'XP',
};
