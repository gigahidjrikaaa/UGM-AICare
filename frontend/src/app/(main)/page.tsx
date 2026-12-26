import dynamic from 'next/dynamic';
import HeroSection from '@/components/landing/HeroSection';

// Dynamic imports for below-the-fold code splitting and better performance
const TrustSection = dynamic(() => import('@/components/landing/TrustSection'));
const BenefitsSection = dynamic(() => import('@/components/landing/BenefitsSection'));
const HowItWorksSection = dynamic(() => import('@/components/landing/HowItWorksSection'));
const TestimonialsSection = dynamic(() => import('@/components/landing/TestimonialsSection'));
const FAQSection = dynamic(() => import('@/components/landing/FAQSection'));
const FinalCTASection = dynamic(() => import('@/components/landing/FinalCTASection'));

export default function Home() {
  return (
    <div className="min-h-screen w-full bg-transparent text-white selection:bg-[#FFCA40] selection:text-[#001D58]">
      {/*
        Landing Page Structure:
        1. Hero - First impression, main CTA
        2. Trust - UGM partner logos
        3. Benefits - Core value for UGM students
        4. How It Works - 3-step process with escalation flow
        5. Capabilities - What Aika actually does today
        6. FAQ - Common concerns answered
        7. Final CTA - Last call to start
      */}

      {/* Hero Section - Main landing area with CTA */}
      <HeroSection />

      {/* Trust Section - Partner logos */}
      <TrustSection />

      {/* Benefits Section - 3 core benefits of using UGM-AICare */}
      <BenefitsSection />

      {/* How It Works - Step-by-step guide */}
      <HowItWorksSection />

      {/* Capabilities - What Aika does today */}
      <TestimonialsSection />

      {/* FAQ Section - Common questions answered */}
      <FAQSection />

      {/* Final CTA */}
      <FinalCTASection />
    </div>
  );
}
