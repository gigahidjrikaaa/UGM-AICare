/**
 * Canonical Indonesia & UGM emergency crisis contacts (single source of truth).
 *
 * Mirrors `backend/app/core/crisis_resources.py` — keep both modules in sync
 * whenever a hotline number or campus phone changes.
 *
 * Note on extensions:
 * Mobile dialers handle `tel:119` reliably whereas `tel:119;ext=8` can fail on
 * some devices. Always display `119 ext. 8` (or "119 tekan 8") alongside the
 * dialable `tel:119` URI so callers know which extension to press.
 */

export interface CrisisContact {
  readonly id: 'emergency-dispatch' | 'sejiwa' | 'ugm-crisis-center' | 'medical-emergency';
  readonly title: string;
  readonly shortLabel: string;
  readonly descriptionId: string;
  readonly descriptionEn: string;
  /** Human-readable phone number (may include extension text like "ext. 8"). */
  readonly displayPhone: string;
  /** Dialable digits only (with optional leading +) for `tel:` links. */
  readonly dialNumber: string;
  /** Ready-to-use `tel:` URI with no spaces or extensions. */
  readonly telHref: string;
  /** Optional WhatsApp digits (country code, no leading +) and URL. */
  readonly whatsappDigits?: string;
  readonly whatsappHref?: string;
  /** Optional official URL. */
  readonly website?: string;
  /** Availability hours string. */
  readonly hours: string;
  /** Optional extension instruction when dialing the base number. */
  readonly extensionHintId?: string;
  readonly extensionHintEn?: string;
}

export interface CampusHealthContact {
  readonly id: 'ugm-gmc';
  readonly name: string;
  readonly shortName: string;
  readonly description: string;
  readonly targetAudience: string;
  readonly servicesOffered: readonly string[];
  readonly address: string;
  readonly displayPhone: string;
  readonly dialNumber: string;
  readonly telHref: string;
  readonly whatsappDigits: string;
  readonly whatsappHref: string;
  readonly website: string;
  readonly operatingHours: string;
}

export function toTelHref(dialNumber: string): string {
  const cleaned = dialNumber.replace(/[^\d+]/g, '');
  return `tel:${cleaned}`;
}

export function toWhatsAppHref(whatsappDigits: string): string {
  const cleaned = whatsappDigits.replace(/\D/g, '');
  return `https://wa.me/${cleaned}`;
}

export const EMERGENCY_DISPATCH: CrisisContact = {
  id: 'emergency-dispatch',
  title: '112 Pusat Panggilan Darurat',
  shortLabel: 'Emergency Services (112)',
  descriptionId: 'Nomor darurat nasional (polisi, ambulans, pemadam). Gratis, 24 jam.',
  descriptionEn: 'National emergency dispatch (police, ambulance, fire). Free, 24/7.',
  displayPhone: '112',
  dialNumber: '112',
  telHref: toTelHref('112'),
  hours: '24/7',
};

export const SEJIWA: CrisisContact = {
  id: 'sejiwa',
  title: 'SEJIWA 119 tekan 8',
  shortLabel: 'SEJIWA · 119 ext. 8',
  descriptionId: 'Hotline kesehatan jiwa Kemenkes RI. Gratis, 24 jam.',
  descriptionEn: 'Ministry of Health national mental-health hotline. Free, 24/7.',
  displayPhone: '119 ext. 8',
  dialNumber: '119',
  telHref: toTelHref('119'),
  website: 'https://healing119.id',
  hours: '24/7',
  extensionHintId: 'Hubungi 119, lalu tekan 8',
  extensionHintEn: 'Dial 119, then press 8',
};

export const UGM_CRISIS_CENTER: CrisisContact = {
  id: 'ugm-crisis-center',
  title: 'Crisis Centre UGM',
  shortLabel: 'Crisis Centre UGM',
  descriptionId: 'Layanan krisis kampus untuk mahasiswa UGM.',
  descriptionEn: '24/7 campus crisis support line for UGM students.',
  displayPhone: '0851-0111-0800',
  dialNumber: '+6285101110800',
  telHref: toTelHref('+6285101110800'),
  whatsappDigits: '6285101110800',
  whatsappHref: toWhatsAppHref('6285101110800'),
  website: 'https://ditmawa.ugm.ac.id',
  hours: '24/7',
};

export const MEDICAL_EMERGENCY: CrisisContact = {
  id: 'medical-emergency',
  title: '119 Gawat Darurat Medis',
  shortLabel: 'Medical Emergency (119)',
  descriptionId: 'Ambulans dan bantuan medis nasional. Gratis, 24 jam.',
  descriptionEn: 'National medical emergency and ambulance service. Free, 24/7.',
  displayPhone: '119',
  dialNumber: '119',
  telHref: toTelHref('119'),
  hours: '24/7',
};

export const UGM_GMC: CampusHealthContact = {
  id: 'ugm-gmc',
  name: 'Gadjah Mada Medical Center (GMC)',
  shortName: 'GMC UGM',
  description:
    'Medical and psychological services for the UGM community. Book ahead for counseling sessions.',
  targetAudience: 'UGM students & staff',
  servicesOffered: ['Psychological Counseling', 'Medical Consultation', 'Health Checks'],
  address: 'SEKIP Blok L3, Sinduadi, Sleman, DIY',
  displayPhone: '+62 (0274) 551412',
  dialNumber: '+62274551412',
  telHref: toTelHref('+62274551412'),
  whatsappDigits: '6281328786991',
  whatsappHref: toWhatsAppHref('6281328786991'),
  website: 'https://gmc.ugm.ac.id',
  operatingHours: 'Mon-Fri 07.30–20.00 • Sat 07.30–14.00',
};

/** Ordered canonical list mirroring `backend/app/core/crisis_resources.py`. */
export const CRISIS_HOTLINE_LIST: readonly CrisisContact[] = [
  SEJIWA,
  EMERGENCY_DISPATCH,
  UGM_CRISIS_CENTER,
  MEDICAL_EMERGENCY,
];

/** High-priority contacts shown in emergency crisis banners (e.g., `/resources`). */
export const IMMEDIATE_HELP_CONTACTS: readonly CrisisContact[] = [
  EMERGENCY_DISPATCH,
  SEJIWA,
  UGM_CRISIS_CENTER,
];

/** One-line Indonesian hotline summary for banners and chat safety notices. */
export const CRISIS_BANNER_TEXT_ID =
  `SEJIWA ${SEJIWA.displayPhone} (hubungi ${SEJIWA.dialNumber}, tekan 8 — gratis, 24 jam), ` +
  `Crisis Centre UGM ${UGM_CRISIS_CENTER.displayPhone}, ` +
  `atau layanan darurat ${EMERGENCY_DISPATCH.displayPhone}.`;
