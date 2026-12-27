"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";

import { FiUser } from "@/icons";
import { useI18n } from "@/i18n/I18nProvider";
import SignupProgress from "@/components/signup/SignupProgress";
import SignupStep1 from "@/components/signup/SignupStep1";
import SignupStep2 from "@/components/signup/SignupStep2";
import SignupStep3 from "@/components/signup/SignupStep3";
import SignupStep4 from "@/components/signup/SignupStep4";
import { registerUser } from "@/services/api";

import { PlatformFactsCarousel } from "./components/PlatformFactsCarousel";
import {
  INITIAL_SIGNUP_FORM,
  PLATFORM_FACTS,
  validateSignupStep,
  type SignupFormData,
} from "./constants";

const TOTAL_STEPS = 4;

export default function SignUp() {
  const router = useRouter();
  const { t } = useI18n();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<SignupFormData>(INITIAL_SIGNUP_FORM);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [factIndex, setFactIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setFactIndex((prev) => (prev + 1) % PLATFORM_FACTS.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    setError(null);
  }, []);

  const handleNext = useCallback(() => {
    const validationError = validateSignupStep(currentStep, formData, t);
    setError(validationError);
    if (!validationError) {
      setCurrentStep((prev) => Math.min(prev + 1, TOTAL_STEPS));
    }
  }, [currentStep, formData, t]);

  const handleBack = useCallback(() => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    setError(null);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validateSignupStep(4, formData, t);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await registerUser({
        name: `${formData.firstName} ${formData.lastName}`,
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
        city: formData.city,
        university: formData.university,
        major: formData.major,
        yearOfStudy: formData.yearOfStudy,
        password: formData.password,
        allowEmailCheckins: formData.allowEmailCheckins,
      });

      setSuccess(
        t(
          "signup.status.success",
          "Akun berhasil dibuat! Mengalihkan ke halaman masuk...",
        ),
      );
      setTimeout(() => {
        router.push("/signin");
      }, 2000);
    } catch (err: unknown) {
      setError(
        (err instanceof Error && err.message) ||
          t(
            "signup.status.unexpected_error",
            "Terjadi kesalahan tak terduga. Coba lagi.",
          ),
      );
      console.error("Registration error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex relative pt-24">
      <PlatformFactsCarousel
        factIndex={factIndex}
        onSelect={setFactIndex}
        onPrev={() => setFactIndex((prev) => (prev === 0 ? PLATFORM_FACTS.length - 1 : prev - 1))}
        onNext={() => setFactIndex((prev) => (prev === PLATFORM_FACTS.length - 1 ? 0 : prev + 1))}
      />

      <div className="w-full lg:w-2/3 flex items-center justify-center p-6 lg:p-8 relative z-10">
        <div className="w-full max-w-xl">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="bg-[#04112E]/90 rounded-3xl shadow-2xl border border-white/10 p-6 sm:p-8"
          >
            <SignupProgress currentStep={currentStep} totalSteps={TOTAL_STEPS} />

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-red-300 text-sm"
              >
                {error}
              </motion.div>
            )}

            {success && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-4 bg-green-500/20 border border-green-500/50 rounded-xl text-green-300 text-sm"
              >
                {success}
              </motion.div>
            )}

            <AnimatePresence mode="wait">
              {currentStep === 1 && (
                <SignupStep1
                  key="step1"
                  formData={formData}
                  onChange={handleInputChange}
                  onNext={handleNext}
                />
              )}
              {currentStep === 2 && (
                <SignupStep2
                  key="step2"
                  formData={formData}
                  onChange={handleInputChange}
                  onNext={handleNext}
                  onBack={handleBack}
                />
              )}
              {currentStep === 3 && (
                <SignupStep3
                  key="step3"
                  formData={formData}
                  onChange={handleInputChange}
                  onNext={handleNext}
                  onBack={handleBack}
                />
              )}
              {currentStep === 4 && (
                <SignupStep4
                  key="step4"
                  formData={formData}
                  onChange={handleInputChange}
                  onSubmit={handleSubmit}
                  onBack={handleBack}
                  isLoading={isLoading}
                />
              )}
            </AnimatePresence>

            <div className="mt-8 space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-white/15" />
                <span className="text-xs text-white/60 whitespace-nowrap">
                  {t("signup.footer.or", "atau")}
                </span>
                <div className="h-px flex-1 bg-white/15" />
              </div>

              <div className="text-center">
                <Link
                  href="/signin-ugm"
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm font-medium text-white transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-white/25 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] focus-visible:ring-offset-2 focus-visible:ring-offset-[#001D58]"
                >
                  <FiUser className="mr-2 shrink-0 text-[#FFCA40]" size={16} />
                  {t("signup.footer.ugm_google", "Mahasiswa UGM — Masuk dengan Google")}
                </Link>
              </div>

              <p className="text-white/70 text-sm text-center">
                {t("signup.footer.already_have", "Sudah punya akun?")}{" "}
                <Link
                  href="/signin"
                  className="text-[#FFCA40] hover:text-[#FFAB00] font-semibold transition-colors duration-200 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] focus-visible:ring-offset-2 focus-visible:ring-offset-[#001D58]"
                >
                  {t("signup.footer.sign_in_here", "Masuk di sini")}
                </Link>
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
