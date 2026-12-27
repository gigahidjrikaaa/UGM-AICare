export const studentEn = {
  // Landing: Benefits section tags
  'landing.benefits.tag.anxiety': 'Anxiety Management',
  'landing.benefits.tag.academic': 'Academic Stress',
  'landing.benefits.tag.sleep': 'Sleep Hygiene',
  'landing.benefits.tag.social': 'Social Connection',

  // Landing: How it works comparison & escalation preview
  'landing.how.compare.generic_label': 'Typical chatbot',
  'landing.how.compare.user_msg': '"I am feeling sad."',
  'landing.how.compare.generic_reply1': '"I am sorry to hear that." (generic sympathy)',
  'landing.how.compare.generic_reply2': '"What would you like to talk about today?" (passive loop)',
  'landing.how.compare.aika_label': 'What Aika does',
  'landing.how.flow.s1.title': '1. Notices distress',
  'landing.how.flow.s1.desc': 'Reads what you write and gauges how urgent the situation is.',
  'landing.how.flow.s2.title': '2. Offers grounding steps',
  'landing.how.flow.s2.desc': 'Suggests coping exercises like box breathing you can try right away.',
  'landing.how.flow.s3.title': '3. Connects you to a counselor',
  'landing.how.flow.s3.desc': 'Prepares a session summary for a UGM counselor, only with your permission.',
  'landing.how.preview.topbar': 'Counselor Dashboard',
  'landing.how.preview.badge_example': 'Example',
  'landing.how.preview.heading': 'Escalation summary',
  'landing.how.preview.status_pending': 'Pending Review',
  'landing.how.preview.summary_label': 'Aika Summary',
  'landing.how.preview.summary_before': '"User shows signs of ',
  'landing.how.preview.summary_term1': 'academic anxiety',
  'landing.how.preview.summary_mid': ' and mentioned ',
  'landing.how.preview.summary_term2': 'sleep disruption',
  'landing.how.preview.summary_after':
    '. A grounding exercise (4-7-8 breathing) was tried, and the user asked to speak with a human."',
  'landing.how.preview.notice': 'A counselor reviews the summary before the case is escalated.',
  'landing.how.preview.cta': 'Accept Case & Open Chat',
  'landing.how.preview.caption':
    'Counselors receive a structured summary so they can follow up faster.',

  // Landing: Testimonials / capabilities section
  'landing.stories.chip.free': 'Free for UGM students',
  'landing.stories.chip.counseling': 'Integrated campus counseling',
  'landing.stories.c1.tag': 'Early detection',
  'landing.stories.c1.title': 'Spots changes early',
  'landing.stories.c1.text':
    'Aika reads patterns from your conversations and check-ins. When risk signals look serious, campus counselors are notified through a reviewed escalation flow. You are not alone with it.',
  'landing.stories.c2.tag': 'Everyday tools',
  'landing.stories.c2.title': 'Small practices that add up',
  'landing.stories.c2.text':
    'Guided breathing exercises, journaling with mood insights, daily quests, and follow-ups on plans you make with Aika: small, consistent steps that fit between classes.',
  'landing.stories.c3.tag': 'Privacy by design',
  'landing.stories.c3.title': 'Your data stays yours',
  'landing.stories.c3.text':
    'Insights are computed with differential privacy, your AI memory is encrypted, and every consent toggle (research, data sharing, proactive messages) can be turned off anytime in your profile.',

  // Signup validation, feedback & footer
  'signup.validation.email': 'Please enter a valid email address.',
  'signup.validation.password_min': 'Password must be at least 8 characters long.',
  'signup.validation.password_strength':
    'Password must contain uppercase, lowercase, number, and special character.',
  'signup.validation.password_match': 'Passwords do not match.',
  'signup.validation.name_required': 'Please enter your first and last name.',
  'signup.validation.terms_required': 'Please agree to the Terms of Service and Privacy Policy.',
  'signup.status.success': 'Account created successfully! Redirecting to sign in...',
  'signup.status.unexpected_error': 'An unexpected error occurred. Please try again.',
  'signup.footer.or': 'or',
  'signup.footer.ugm_google': 'UGM Students - Sign in with Google',
  'signup.footer.already_have': 'Already have an account?',
  'signup.footer.sign_in_here': 'Sign in here',

  // Quests page & QuestBoard
  'quests.eyebrow': 'UGM-AICare Quests',
  'quests.title': 'Your daily quests',
  'quests.subtitle':
    'Complete quests to maintain your daily balance and collect Harmony with your guild.',
  'quests.back_dashboard': 'Back to dashboard',
  'quests.board.title': 'Quest Board',
  'quests.board.subtitle': 'Daily steps prepared by Aika to help keep you balanced.',
  'quests.streak_days': '{count} day streak',
  'quests.status.active': 'Active',
  'quests.status.completed': 'Completed',
  'quests.status.expired': 'Expired',
  'quests.status.cancelled': 'Cancelled',
  'quests.duration_min': '{minutes} min',
  'quests.compassion_mode': 'Compassion Mode',
  'quests.time.ending_soon': 'Ending soon',
  'quests.time.minutes_left': '{minutes} min left',
  'quests.time.hours_minutes_left': '{hours}h {minutes}m left',
  'quests.btn.completed': 'Quest Completed',
  'quests.btn.processing': 'Processing...',
  'quests.btn.complete': 'Complete Quest',
  'quests.toast.success': 'Quest completed! +{xp} XP, +{joy} JOY',
  'quests.toast.error': 'Failed to complete quest. Please try again later.',
  'quests.loading': 'Loading daily quests...',
  'quests.empty':
    'No quests today. Reach out to a counselor if you need extra support.',
  'quests.daily_fallback':
    'Take a slow breath. One small step today is already enough.',

  // Survey page
  'survey.loading_aria': 'Loading survey',
  'survey.loading': 'Loading survey...',
  'survey.signin_title': 'Sign in to take the survey',
  'survey.signin_desc': 'Please sign in first so your survey responses can be saved securely.',
  'survey.signin_cta': 'Sign In Now',
  'survey.empty': 'No active survey right now.',
  'survey.submit_success': 'Survey submitted successfully.',
  'survey.submit_error': 'Failed to submit survey.',
  'survey.rating_aria': '{rating} out of 5',
  'survey.submitting': 'Submitting...',
  'survey.submit': 'Submit',
} as const;

export const studentId: Record<keyof typeof studentEn, string> = {
  // Landing: Benefits section tags
  'landing.benefits.tag.anxiety': 'Manajemen Kecemasan',
  'landing.benefits.tag.academic': 'Stres Akademik',
  'landing.benefits.tag.sleep': 'Higiene Tidur',
  'landing.benefits.tag.social': 'Koneksi Sosial',

  // Landing: How it works comparison & escalation preview
  'landing.how.compare.generic_label': 'Chatbot biasa',
  'landing.how.compare.user_msg': '"Aku sedang sedih."',
  'landing.how.compare.generic_reply1': '"Aku turut mendengarnya." (simpati umum)',
  'landing.how.compare.generic_reply2': '"Mau bahas apa hari ini?" (loop pasif)',
  'landing.how.compare.aika_label': 'Yang Aika lakukan',
  'landing.how.flow.s1.title': '1. Menyadari distres',
  'landing.how.flow.s1.desc': 'Membaca apa yang kamu tulis dan menilai seberapa mendesak kondisinya.',
  'landing.how.flow.s2.title': '2. Menawarkan langkah grounding',
  'landing.how.flow.s2.desc': 'Menyarankan latihan coping seperti napas kotak yang bisa langsung dicoba.',
  'landing.how.flow.s3.title': '3. Bisa meneruskan ke konselor',
  'landing.how.flow.s3.desc': 'Menyiapkan ringkasan sesi untuk konselor UGM, dan hanya dengan izinmu.',
  'landing.how.preview.topbar': 'Dasbor Konselor',
  'landing.how.preview.badge_example': 'Contoh',
  'landing.how.preview.heading': 'Ringkasan eskalasi',
  'landing.how.preview.status_pending': 'Menunggu Ditinjau',
  'landing.how.preview.summary_label': 'Ringkasan Aika',
  'landing.how.preview.summary_before': '"Pengguna menunjukkan tanda ',
  'landing.how.preview.summary_term1': 'kecemasan akademik',
  'landing.how.preview.summary_mid': ' dan menyebut ',
  'landing.how.preview.summary_term2': 'gangguan tidur',
  'landing.how.preview.summary_after':
    '. Latihan grounding (napas 4-7-8) sudah dicoba, lalu pengguna meminta bicara dengan manusia."',
  'landing.how.preview.notice': 'Konselor meninjau ringkasan sebelum kasus diteruskan.',
  'landing.how.preview.cta': 'Terima Kasus & Buka Chat',
  'landing.how.preview.caption':
    'Konselor menerima ringkasan terstruktur sehingga bisa menindaklanjuti lebih cepat.',

  // Landing: Testimonials / capabilities section
  'landing.stories.chip.free': 'Gratis untuk mahasiswa UGM',
  'landing.stories.chip.counseling': 'Konseling kampus terintegrasi',
  'landing.stories.c1.tag': 'Deteksi dini',
  'landing.stories.c1.title': 'Menyadari perubahan sejak dini',
  'landing.stories.c1.text':
    'Aika membaca pola dari percakapan dan check-in kamu. Saat sinyal risiko terlihat serius, konselor kampus menerima pemberitahuan lewat alur eskalasi yang ditinjau. Kamu tidak sendirian dengan itu.',
  'landing.stories.c2.tag': 'Alat sehari-hari',
  'landing.stories.c2.title': 'Praktik kecil yang menumpuk',
  'landing.stories.c2.text':
    'Latihan napas terpandu, jurnal dengan analisis mood, misi harian, dan tindak lanjut rencana yang kamu buat bersama Aika: langkah kecil dan konsisten, muat di sela kuliah.',
  'landing.stories.c3.tag': 'Privasi sejak desain',
  'landing.stories.c3.title': 'Datamu tetap milikmu',
  'landing.stories.c3.text':
    'Wawasan dihitung dengan differential privacy, memori AI-mu terenkripsi, dan setiap persetujuan (riset, berbagi data, pesan proaktif) bisa kamu matikan kapan saja di profil.',

  // Signup validation, feedback & footer
  'signup.validation.email': 'Mohon masukkan alamat email yang valid.',
  'signup.validation.password_min': 'Kata sandi minimal 8 karakter.',
  'signup.validation.password_strength':
    'Kata sandi harus mengandung huruf besar, huruf kecil, angka, dan karakter khusus.',
  'signup.validation.password_match': 'Kata sandi tidak cocok.',
  'signup.validation.name_required': 'Mohon isi nama depan dan nama belakang.',
  'signup.validation.terms_required': 'Mohon setujui Ketentuan Layanan dan Kebijakan Privasi.',
  'signup.status.success': 'Akun berhasil dibuat! Mengalihkan ke halaman masuk...',
  'signup.status.unexpected_error': 'Terjadi kesalahan tak terduga. Coba lagi.',
  'signup.footer.or': 'atau',
  'signup.footer.ugm_google': 'Mahasiswa UGM - Masuk dengan Google',
  'signup.footer.already_have': 'Sudah punya akun?',
  'signup.footer.sign_in_here': 'Masuk di sini',

  // Quests page & QuestBoard
  'quests.eyebrow': 'Misi UGM-AICare',
  'quests.title': 'Quest harianmu',
  'quests.subtitle':
    'Selesaikan quest untuk menjaga keseimbangan harian dan kumpulkan Harmony bersama guild-mu.',
  'quests.back_dashboard': 'Kembali ke dasbor',
  'quests.board.title': 'Papan Quest',
  'quests.board.subtitle': 'Langkah harian yang disiapkan Aika untuk menjaga keseimbanganmu.',
  'quests.streak_days': '{count} hari streak',
  'quests.status.active': 'Aktif',
  'quests.status.completed': 'Selesai',
  'quests.status.expired': 'Lewat',
  'quests.status.cancelled': 'Dibatalkan',
  'quests.duration_min': '{minutes} menit',
  'quests.compassion_mode': 'Mode Belas Kasih',
  'quests.time.ending_soon': 'Berakhir segera',
  'quests.time.minutes_left': '{minutes} menit lagi',
  'quests.time.hours_minutes_left': '{hours} jam {minutes} menit lagi',
  'quests.btn.completed': 'Quest Selesai',
  'quests.btn.processing': 'Memproses...',
  'quests.btn.complete': 'Selesaikan Quest',
  'quests.toast.success': 'Quest selesai! +{xp} XP, +{joy} JOY',
  'quests.toast.error': 'Gagal menyelesaikan quest. Coba lagi nanti.',
  'quests.loading': 'Memuat quest harian...',
  'quests.empty':
    'Tidak ada quest hari ini. Coba hubungi konselor jika kamu membutuhkan dukungan tambahan.',
  'quests.daily_fallback':
    'Ambil napas sejenak. Satu langkah kecil hari ini sudah cukup berarti.',

  // Survey page
  'survey.loading_aria': 'Memuat survei',
  'survey.loading': 'Memuat survei...',
  'survey.signin_title': 'Masuk untuk Mengisi Survei',
  'survey.signin_desc':
    'Silakan masuk terlebih dahulu agar tanggapan survei kamu dapat disimpan dengan aman.',
  'survey.signin_cta': 'Masuk Sekarang',
  'survey.empty': 'Tidak ada survei aktif saat ini.',
  'survey.submit_success': 'Survei berhasil dikirim.',
  'survey.submit_error': 'Gagal mengirim survei.',
  'survey.rating_aria': '{rating} dari 5',
  'survey.submitting': 'Mengirim...',
  'survey.submit': 'Kirim',
};
