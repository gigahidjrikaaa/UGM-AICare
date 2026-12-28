import { LANDING_FAQS, PATHWAY_LANES } from '@/components/landing/landingData';
import { landingId } from '@/i18n/dictionaries/landing';
import { UGM_CRISIS_CENTER, UGM_GMC } from '@/lib/crisisContacts';

export const LANDING_LAST_MODIFIED = '2026-12-28';

interface JsonLdNode {
  '@type': string;
  '@id'?: string;
  [key: string]: unknown;
}

export interface LandingJsonLdGraph {
  '@context': 'https://schema.org';
  '@graph': JsonLdNode[];
}

export function buildLandingJsonLd(siteUrl: string): LandingJsonLdGraph {
  const baseUrl = siteUrl.replace(/\/+$/, '');
  const orgId = `${baseUrl}/#organization`;
  const websiteId = `${baseUrl}/#website`;
  const appId = `${baseUrl}/#app`;
  const faqId = `${baseUrl}/#faq`;
  const howToId = `${baseUrl}/#gmc-referral-pathway`;

  const faqEntries = LANDING_FAQS.map((faq) => ({
    '@type': 'Question',
    name: landingId[faq.qKey as keyof typeof landingId] ?? faq.qFallback,
    acceptedAnswer: {
      '@type': 'Answer',
      text: landingId[faq.aKey as keyof typeof landingId] ?? faq.aFallback,
    },
  }));

  const howToSteps = PATHWAY_LANES.map((lane, index) => ({
    '@type': 'HowToStep',
    position: index + 1,
    name: landingId[lane.titleKey as keyof typeof landingId] ?? lane.titleFallback,
    text: landingId[lane.descKey as keyof typeof landingId] ?? lane.descFallback,
  }));

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name: 'UGM-AICare',
        url: baseUrl,
        logo: `${baseUrl}/UGM_Lambang.png`,
        description:
          'Pendamping kesehatan mental berbasis AI dan jalur rujukan opt-in ke konselor GMC UGM untuk mahasiswa Universitas Gadjah Mada.',
        parentOrganization: {
          '@type': 'CollegeOrUniversity',
          name: 'Universitas Gadjah Mada',
          url: 'https://ugm.ac.id',
          department: {
            '@type': 'Organization',
            name: 'DTETI Fakultas Teknik UGM',
          },
        },
        areaServed: {
          '@type': 'Place',
          name: 'Yogyakarta, Indonesia',
        },
        contactPoint: [
          {
            '@type': 'ContactPoint',
            contactType: 'emergency',
            name: UGM_CRISIS_CENTER.title,
            telephone: UGM_CRISIS_CENTER.dialNumber,
            areaServed: 'ID',
            availableLanguage: ['Indonesian', 'English'],
          },
          {
            '@type': 'ContactPoint',
            contactType: 'counseling',
            name: UGM_GMC.name,
            telephone: UGM_GMC.dialNumber,
            url: UGM_GMC.website,
            areaServed: 'ID',
            availableLanguage: ['Indonesian', 'English'],
          },
        ],
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        name: 'UGM-AICare',
        url: baseUrl,
        inLanguage: ['id', 'en'],
        publisher: { '@id': orgId },
      },
      {
        '@type': 'WebApplication',
        '@id': appId,
        name: 'UGM-AICare (Aika)',
        url: baseUrl,
        applicationCategory: 'HealthApplication',
        operatingSystem: 'Web',
        inLanguage: ['id', 'en'],
        dateModified: LANDING_LAST_MODIFIED,
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'IDR',
          description: 'Gratis untuk mahasiswa aktif UGM melalui akun Google @mail.ugm.ac.id.',
        },
        featureList: [
          'Chat Aika 24 jam dengan latihan napas 4-7-8 dan CBT singkat',
          'Jurnal harian dan log mood terenkripsi per akun',
          'Ringkasan rujukan opt-in untuk konselor GMC dan HPU UGM',
        ],
        provider: { '@id': orgId },
      },
      {
        '@type': 'FAQPage',
        '@id': faqId,
        url: `${baseUrl}/#faq`,
        inLanguage: 'id',
        mainEntity: faqEntries,
      },
      {
        '@type': 'HowTo',
        '@id': howToId,
        name: landingId['landing.pathway.heading'],
        description: landingId['landing.pathway.subtitle'],
        inLanguage: 'id',
        step: howToSteps,
      },
    ],
  };
}
