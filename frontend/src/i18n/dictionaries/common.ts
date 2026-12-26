export const commonEn = {
  // Extended navigation
  'nav.talk_aika': 'Talk with Aika',
  'nav.journaling': 'Journaling',
  'nav.peer_support': 'Peer Support',
  'nav.quests': 'Quests',
  'nav.insights': 'Insights',
  'nav.proof': 'Proof Timeline',
  'nav.carequest': 'CareQuest',
  'nav.cases': 'Cases',
  'nav.escalations': 'Escalations',

  // Public header chrome & aria labels
  'header.brand_subtitle': 'Mental Health',
  'header.menu': 'Menu',
  'header.open_menu': 'Open menu',
  'header.open_sidebar_menu': 'Open sidebar menu',
  'header.primary_nav': 'Primary navigation',
  'header.open_profile_menu': 'Open profile menu',
  'header.dashboard': 'Dashboard',
  'header.proof': 'Proof',
  'header.sign_in': 'Sign In',
  'header.get_started': 'Get Started',
  'header.ugm_logo_alt': 'UGM Logo',
  'header.profile_alt': 'Profile',

  // Authentication errors
  'auth.error.invalid_credentials': 'Invalid email or password. Please try again.',
  'auth.error.configuration': 'There was a problem signing you in. Please try again later.',
  'auth.error.unexpected': 'An unexpected error occurred. Please try again.',

  // Shared common actions
  'common.loading': 'Loading...',
  'common.error': 'Something went wrong',
  'common.cancel': 'Cancel',
  'common.save': 'Save',
  'common.close': 'Close',
  'common.go': 'Go',
  'common.retry': 'Retry',
  'common.back': 'Back',
  'common.next': 'Next',
  'common.language': 'Language',
} as const;

export const commonId: Record<keyof typeof commonEn, string> = {
  // Extended navigation
  'nav.talk_aika': 'Bicara dengan Aika',
  'nav.journaling': 'Jurnal',
  'nav.peer_support': 'Dukungan Sebaya',
  'nav.quests': 'Misi',
  'nav.insights': 'Wawasan',
  'nav.proof': 'Lini Masa Bukti',
  'nav.carequest': 'CareQuest',
  'nav.cases': 'Kasus',
  'nav.escalations': 'Eskalasi',

  // Public header chrome & aria labels
  'header.brand_subtitle': 'Kesehatan Mental',
  'header.menu': 'Menu',
  'header.open_menu': 'Buka menu',
  'header.open_sidebar_menu': 'Buka menu samping',
  'header.primary_nav': 'Navigasi utama',
  'header.open_profile_menu': 'Buka menu profil',
  'header.dashboard': 'Dasbor',
  'header.proof': 'Bukti',
  'header.sign_in': 'Masuk',
  'header.get_started': 'Mulai',
  'header.ugm_logo_alt': 'Logo UGM',
  'header.profile_alt': 'Profil',

  // Authentication errors
  'auth.error.invalid_credentials': 'Email atau kata sandi tidak valid. Silakan coba lagi.',
  'auth.error.configuration': 'Terjadi masalah saat proses masuk. Silakan coba lagi nanti.',
  'auth.error.unexpected': 'Terjadi kesalahan tak terduga. Silakan coba lagi.',

  // Shared common actions
  'common.loading': 'Memuat...',
  'common.error': 'Terjadi kesalahan',
  'common.cancel': 'Batal',
  'common.save': 'Simpan',
  'common.close': 'Tutup',
  'common.go': 'Cari',
  'common.retry': 'Coba lagi',
  'common.back': 'Kembali',
  'common.next': 'Lanjut',
  'common.language': 'Bahasa',
};
