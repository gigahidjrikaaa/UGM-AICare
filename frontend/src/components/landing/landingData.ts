export interface HeroScenario {
  readonly id: 'thesis' | 'sleep' | 'gmc';
  readonly tabKey: string;
  readonly tabFallback: string;
  readonly userKey: string;
  readonly userFallback: string;
  readonly replyKey: string;
  readonly replyFallback: string;
  readonly nextStepKey: string;
  readonly nextStepFallback: string;
  readonly toolTagKey: string;
  readonly toolTagFallback: string;
}

export const HERO_SCENARIOS: readonly HeroScenario[] = [
  {
    id: 'thesis',
    tabKey: 'landing.hero.workspace.s1.tab',
    tabFallback: 'Revisi skripsi',
    userKey: 'landing.hero.workspace.s1.user',
    userFallback:
      'Bab 4 balik lagi dari dosbing, rasanya buntu dan nggak sanggup buka dokumennya.',
    replyKey: 'landing.hero.workspace.s1.reply',
    replyFallback:
      'Berat rasanya saat revisi datang bertumpuk. Coba tulis tiga poin catatan dosbing yang paling pendek dulu, lalu kerjakan poin pertama selama 15 menit pakai timer tanpa edit kalimat.',
    nextStepKey: 'landing.hero.workspace.s1.next_step',
    nextStepFallback: 'Latihan pecah tugas 15 menit',
    toolTagKey: 'landing.hero.workspace.s1.tool_tag',
    toolTagFallback: 'CBT · Manajemen beban',
  },
  {
    id: 'sleep',
    tabKey: 'landing.hero.workspace.s2.tab',
    tabFallback: 'Susah tidur UTS',
    userKey: 'landing.hero.workspace.s2.user',
    userFallback:
      'Besok UTS jam 7.30, tapi jam 2 pagi masih gelisah dan kepala muter terus soal materi.',
    replyKey: 'landing.hero.workspace.s2.reply',
    replyFallback:
      'Kalau dipaksa tidur saat tegang, badan biasanya makin terjaga. Coba napas 4-7-8 tiga siklus dulu, lalu tulis daftar singkat materi yang cukup dibaca ulang besok pagi selama 20 menit.',
    nextStepKey: 'landing.hero.workspace.s2.next_step',
    nextStepFallback: 'Napas terpandu 4-7-8 (2 menit)',
    toolTagKey: 'landing.hero.workspace.s2.tool_tag',
    toolTagFallback: 'Grounding · Relaksasi',
  },
  {
    id: 'gmc',
    tabKey: 'landing.hero.workspace.s3.tab',
    tabFallback: 'Konseling GMC',
    userKey: 'landing.hero.workspace.s3.user',
    userFallback:
      'Dua minggu ini susah fokus kuliah dan mau bicara sama psikolog GMC, tapi bingung mulai cerita dari mana.',
    replyKey: 'landing.hero.workspace.s3.reply',
    replyFallback:
      'Aika bisa menyusun ringkasan keluhan utama dan pola tidurmu dua minggu terakhir dalam format singkat. Kamu memeriksa isinya dulu, lalu memutuskan apakah ringkasan itu dibagikan saat daftar ke GMC UGM.',
    nextStepKey: 'landing.hero.workspace.s3.next_step',
    nextStepFallback: 'Siapkan ringkasan opt-in GMC UGM',
    toolTagKey: 'landing.hero.workspace.s3.tool_tag',
    toolTagFallback: 'Rujukan · GMC / HPU',
  },
];

export interface ProductModuleItem {
  readonly id: 'grounding' | 'journal' | 'referral';
  readonly index: string;
  readonly titleKey: string;
  readonly titleFallback: string;
  readonly descKey: string;
  readonly descFallback: string;
  readonly metaKey: string;
  readonly metaFallback: string;
}

export const PRODUCT_MODULES: readonly ProductModuleItem[] = [
  {
    id: 'grounding',
    index: '01',
    titleKey: 'landing.tools.t1.title',
    titleFallback: 'Chat Aika dan latihan grounding',
    descKey: 'landing.tools.t1.desc',
    descFallback:
      'Tulis kendala kuliah, revisi skripsi, atau jadwal padat, lalu jalankan latihan napas terpandu dan langkah CBT singkat bersama Aika.',
    metaKey: 'landing.tools.t1.meta',
    metaFallback: 'Napas 4-7-8 · Reframing CBT · 24 jam',
  },
  {
    id: 'journal',
    index: '02',
    titleKey: 'landing.tools.t2.title',
    titleFallback: 'Jurnal harian dan catatan mood',
    descKey: 'landing.tools.t2.desc',
    descFallback:
      'Catat kondisi harian setelah kuliah atau KKN untuk melihat pola stres dan perubahan jam tidur selama satu semester berjalan.',
    metaKey: 'landing.tools.t2.meta',
    metaFallback: 'Check-in harian · Log tren · Terenkripsi',
  },
  {
    id: 'referral',
    index: '03',
    titleKey: 'landing.tools.t3.title',
    titleFallback: 'Ringkasan terstruktur untuk konselor GMC',
    descKey: 'landing.tools.t3.desc',
    descFallback:
      'Susun catatan keluhan utama dari riwayat chat untuk dibawa ke konselor GMC atau HPU UGM saat kamu siap berkonsultasi.',
    metaKey: 'landing.tools.t3.meta',
    metaFallback: 'Persetujuan opt-in · Bisa diedit · GMC / HPU',
  },
];

export const GROUNDING_STEPS = [
  { key: 'landing.tools.t1.step1', fallback: 'Tarik napas pelan lewat hidung — 4 detik' },
  { key: 'landing.tools.t1.step2', fallback: 'Tahan ringan dengan bahu rileks — 7 detik' },
  { key: 'landing.tools.t1.step3', fallback: 'Hembuskan perlahan lewat mulut — 8 detik' },
] as const;

export interface MoodBarDatum {
  readonly day: string;
  readonly heightPct: number;
  readonly tone: 'steady' | 'strained' | 'rested';
}

export const WEEKLY_MOOD_BARS: readonly MoodBarDatum[] = [
  { day: 'Sen', heightPct: 58, tone: 'steady' },
  { day: 'Sel', heightPct: 40, tone: 'strained' },
  { day: 'Rab', heightPct: 32, tone: 'strained' },
  { day: 'Kam', heightPct: 54, tone: 'steady' },
  { day: 'Jum', heightPct: 68, tone: 'rested' },
  { day: 'Sab', heightPct: 78, tone: 'rested' },
  { day: 'Min', heightPct: 72, tone: 'rested' },
];

export const PATHWAY_LANES = [
  {
    index: '01',
    id: 'triage',
    titleKey: 'landing.pathway.steps.s1.title',
    titleFallback: 'Deteksi topik dan tingkat urgensi',
    descKey: 'landing.pathway.steps.s1.desc',
    descFallback:
      'Aika membaca konteks pesanmu untuk membedakan stres akademik harian dari tanda krisis yang butuh bantuan segera.',
  },
  {
    index: '02',
    id: 'review',
    titleKey: 'landing.pathway.steps.s2.title',
    titleFallback: 'Tinjau ringkasan sebelum dibagikan',
    descKey: 'landing.pathway.steps.s2.desc',
    descFallback:
      'Saat kamu meminta rujukan, Aika menyusun poin keluhan dan latihan yang sudah dicoba agar kamu bisa memeriksa tiap barisnya.',
  },
  {
    index: '03',
    id: 'handoff',
    titleKey: 'landing.pathway.steps.s3.title',
    titleFallback: 'Teruskan ke konselor GMC secara opt-in',
    descKey: 'landing.pathway.steps.s3.desc',
    descFallback:
      'Ringkasan hanya masuk ke antrean konselor GMC atau HPU UGM setelah kamu menyetujui pengiriman di dalam aplikasi.',
  },
] as const;

export const PRIVACY_LEDGER_ITEMS = [
  {
    id: 'private',
    labelKey: 'landing.pathway.ledger.private.label',
    labelFallback: 'Tersimpan privat',
    textKey: 'landing.pathway.ledger.private.text',
    textFallback:
      'Memori percakapan Aika terenkripsi, dan analitik agregat memakai differential privacy sehingga catatan pribadimu tidak terbaca secara individu.',
  },
  {
    id: 'optin',
    labelKey: 'landing.pathway.ledger.optin.label',
    labelFallback: 'Kendali opt-in',
    textKey: 'landing.pathway.ledger.optin.text',
    textFallback:
      'Rujukan ke konselor GMC, partisipasi riset, dan pesan check-in proaktif dapat dinyalakan atau dimatikan kapan saja di menu Profil.',
  },
  {
    id: 'limits',
    labelKey: 'landing.pathway.ledger.limits.label',
    labelFallback: 'Batas medis & darurat',
    textKey: 'landing.pathway.ledger.limits.text',
    textFallback:
      'Aika adalah pendamping AI, bukan dokter, psikolog, atau layanan gawat darurat. Untuk bahaya segera, hubungi 112, SEJIWA 119 tekan 8, atau Crisis Centre UGM.',
  },
] as const;

export const LANDING_FAQS = [
  {
    id: '01',
    qKey: 'landing.faq.q1',
    qFallback: 'Apakah Aika menggantikan psikolog atau konselor GMC?',
    aKey: 'landing.faq.a1',
    aFallback:
      'Tidak. Aika membantu latihan grounding, pencatatan mood, dan penyusunan ringkasan sebelum konseling. Diagnosis klinis, terapi, dan pengobatan tetap ditangani psikolog atau dokter di GMC UGM.',
  },
  {
    id: '02',
    qKey: 'landing.faq.q2',
    qFallback: 'Apa yang harus dilakukan jika sedang dalam kondisi darurat?',
    aKey: 'landing.faq.a2',
    aFallback:
      'Jika ada risiko menyakiti diri sendiri atau orang lain, segera hubungi 112, SEJIWA di 119 lalu tekan 8, atau Crisis Centre UGM di 0851-0111-0800. Aika menampilkan nomor darurat tersebut, tetapi layanan darurat tetap harus dihubungi langsung.',
  },
  {
    id: '03',
    qKey: 'landing.faq.q3',
    qFallback: 'Apakah dosen atau pihak fakultas bisa membaca riwayat chat saya?',
    aKey: 'landing.faq.a3',
    aFallback:
      'Tidak. Memori percakapan terenkripsi dan tertutup bagi dosen maupun fakultas. Ringkasan hanya dikirim ke konselor GMC atau HPU setelah kamu menyetujui rujukan opt-in, dan kamu bisa mencabut izin atau menghapus data di Profil.',
  },
  {
    id: '04',
    qKey: 'landing.faq.q4',
    qFallback: 'Apakah UGM-AICare gratis untuk mahasiswa UGM?',
    aKey: 'landing.faq.a4',
    aFallback:
      'Ya. Mahasiswa aktif UGM dapat masuk gratis memakai akun Google UGM (@mail.ugm.ac.id).',
  },
  {
    id: '05',
    qKey: 'landing.faq.q5',
    qFallback: 'Apa bedanya Aika dengan chatbot AI umum?',
    aKey: 'landing.faq.a5',
    aFallback:
      'Aika dikembangkan di DTETI Fakultas Teknik UGM dengan alur latihan berbasis CBT, jurnal mood terenkripsi, deteksi sinyal krisis, dan jalur rujukan opt-in ke konselor GMC serta HPU UGM.',
  },
] as const;
