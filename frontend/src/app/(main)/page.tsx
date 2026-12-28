import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import HeroSection from '@/components/landing/HeroSection';
import { buildLandingJsonLd } from '@/lib/landingSchema';
import { getSiteUrl } from '@/lib/siteUrl';

const ProductMechanicsSection = dynamic(
  () => import('@/components/landing/ProductMechanicsSection'),
);
const SafetyArchitectureSection = dynamic(
  () => import('@/components/landing/SafetyArchitectureSection'),
);
const FAQSection = dynamic(() => import('@/components/landing/FAQSection'));
const FinalCTASection = dynamic(
  () => import('@/components/landing/FinalCTASection'),
);

export const metadata: Metadata = {
  title: 'UGM-AICare | Pendamping Kesehatan Mental AI untuk Mahasiswa UGM',
  description:
    'Ngobrol 24 jam dengan Aika, catat jurnal mood terenkripsi, dan kirim ringkasan opt-in ke konselor GMC UGM. Gratis dengan akun Google @mail.ugm.ac.id.',
  alternates: {
    canonical: '/',
  },
};

export default function Home() {
  const jsonLd = buildLandingJsonLd(getSiteUrl());
  const serializedJsonLd = JSON.stringify(jsonLd).replace(/</g, '\\u003c');

  return (
    <div className="min-h-screen w-full bg-transparent text-white selection:bg-[#FFCA40] selection:text-[#001D58]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializedJsonLd }}
      />
      <HeroSection />
      <ProductMechanicsSection />
      <SafetyArchitectureSection />
      <FAQSection />
      <FinalCTASection />
    </div>
  );
}
