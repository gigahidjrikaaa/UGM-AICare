import dynamic from 'next/dynamic';
import HeroSection from '@/components/landing/HeroSection';

// Dynamic imports for below-the-fold code splitting and better performance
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

export default function Home() {
  return (
    <div className="min-h-screen w-full bg-transparent text-white selection:bg-[#FFCA40] selection:text-[#001D58]">
      {/* 1. Hero & institutional attribution */}
      <HeroSection />

      {/* 2. Product mechanics switcher (Chat, Journal, GMC Summary) */}
      <ProductMechanicsSection />

      {/* 3. Safety pipeline, privacy ledger & 24/7 emergency panel */}
      <SafetyArchitectureSection />

      {/* 4. FAQ */}
      <FAQSection />

      {/* 5. Final CTA band */}
      <FinalCTASection />
    </div>
  );
}
