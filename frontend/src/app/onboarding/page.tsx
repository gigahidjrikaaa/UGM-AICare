"use client";

// Onboarding & consent wizard — shown once per user (ledger-based detection,
// see backend/app/routes/onboarding.py). Standalone full-screen flow outside
// the (main) group so the AppLayout gate never redirects it into itself.
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { toast } from "react-hot-toast";
import SignupProgress from "@/components/signup/SignupProgress";
import AmbientParticleLayer from "@/components/ui/AmbientParticleLayer";
import { SanctuaryCard } from "@/components/ui/SanctuaryPrimitives";
import { SANCTUARY_EASING } from "@/lib/designSystem";
import OnboardingWelcome from "@/components/onboarding/OnboardingWelcome";
import OnboardingPrivacyStep from "@/components/onboarding/OnboardingPrivacyStep";
import OnboardingSupportStep from "@/components/onboarding/OnboardingSupportStep";
import OnboardingSummary from "@/components/onboarding/OnboardingSummary";
import {
  DEFAULT_ONBOARDING_CHOICES,
  type OnboardingChoices,
} from "@/components/onboarding/choices";
import { completeOnboarding } from "@/services/onboardingApi";

const TOTAL_STEPS = 4;
const STEP_LABELS = ["Selamat Datang", "Privasi & Data", "Dukungan", "Selesai"];

export default function OnboardingPage() {
  const { status } = useSession();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [currentStep, setCurrentStep] = useState(1);
  const [choices, setChoices] = useState<OnboardingChoices>(DEFAULT_ONBOARDING_CHOICES);
  const [isLoading, setIsLoading] = useState(false);

  const stepMotion = prefersReducedMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.15 },
      }
    : {
        initial: { opacity: 0, x: 12 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -12 },
        transition: { duration: 0.22, ease: SANCTUARY_EASING },
      };

  const onToggle = (field: keyof OnboardingChoices, value: boolean) =>
    setChoices((prev) => ({ ...prev, [field]: value }));

  const handleBack = () => setCurrentStep((prev) => Math.max(prev - 1, 1));

  const handleFinish = async () => {
    setIsLoading(true);
    try {
      await completeOnboarding(choices);
      toast.success("Pengaturan disimpan. Selamat beraktivitas!");
      router.push("/dashboard");
    } catch {
      toast.error("Gagal menyimpan pilihan. Coba lagi, ya.");
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (status === "unauthenticated") {
      // proxy.ts normally guards this; client-side safety net.
      router.replace("/signin");
    }
  }, [status, router]);

  if (status === "unauthenticated") {
    return null;
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-x-clip bg-[#001D58] px-4 py-10 sm:px-6">
      <AmbientParticleLayer />
      <div className="relative z-10 w-full max-w-xl">
        <div className="mb-6 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFCA40]/85">
            UGM-AICare
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Atur preferensi privasi &amp; dukungan kamu
          </p>
        </div>

        <SignupProgress
          currentStep={currentStep}
          totalSteps={TOTAL_STEPS}
          stepLabels={STEP_LABELS}
        />

        <SanctuaryCard accentTop padding="lg">
          <AnimatePresence mode="wait">
            {currentStep === 1 && (
              <motion.div key="step-1" {...stepMotion}>
                <OnboardingWelcome onNext={() => setCurrentStep(2)} />
              </motion.div>
            )}
            {currentStep === 2 && (
              <motion.div key="step-2" {...stepMotion}>
                <OnboardingPrivacyStep
                  choices={choices}
                  onToggle={onToggle}
                  onNext={() => setCurrentStep(3)}
                  onBack={handleBack}
                />
              </motion.div>
            )}
            {currentStep === 3 && (
              <motion.div key="step-3" {...stepMotion}>
                <OnboardingSupportStep
                  choices={choices}
                  onToggle={onToggle}
                  onNext={() => setCurrentStep(4)}
                  onBack={handleBack}
                />
              </motion.div>
            )}
            {currentStep === 4 && (
              <motion.div key="step-4" {...stepMotion}>
                <OnboardingSummary
                  choices={choices}
                  onToggle={onToggle}
                  onFinish={handleFinish}
                  onBack={handleBack}
                  isLoading={isLoading}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </SanctuaryCard>
      </div>
    </div>
  );
}
