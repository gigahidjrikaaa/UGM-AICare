"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";

import { AuthShell } from "@/components/auth/AuthShell";
import {
  AUTH_ERROR_BANNER,
  AUTH_SUCCESS_BANNER,
} from "@/components/auth/authStyles";
import SignupProgress from "@/components/signup/SignupProgress";
import SignupStep1 from "@/components/signup/SignupStep1";
import SignupStep2 from "@/components/signup/SignupStep2";
import SignupStep3 from "@/components/signup/SignupStep3";
import SignupStep4 from "@/components/signup/SignupStep4";
import { FOCUS_RING } from "@/components/ui/a11y";
import { useI18n } from "@/i18n/I18nProvider";
import { FiAlertCircle, FiCheckCircle } from "@/icons";
import { registerUser } from "@/services/api";

import {
  INITIAL_SIGNUP_FORM,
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

  const stepLabels = useMemo(
    () => [
      t("auth.signup.steps.account", "Akun"),
      t("auth.signup.steps.personal", "Pribadi"),
      t("auth.signup.steps.academic", "Akademik"),
      t("auth.signup.steps.preferences", "Preferensi"),
    ],
    [t],
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { name, value, type } = e.target;
      if (type === "checkbox") {
        const checked = (e.target as HTMLInputElement).checked;
        setFormData((prev) => ({ ...prev, [name]: checked }));
      } else {
        setFormData((prev) => ({ ...prev, [name]: value }));
      }
      setError(null);
    },
    [],
  );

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
    <AuthShell mode="signup">
      <SignupProgress
        currentStep={currentStep}
        totalSteps={TOTAL_STEPS}
        stepLabels={stepLabels}
      />

      {error && (
        <motion.div
          role="alert"
          aria-live="assertive"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className={AUTH_ERROR_BANNER}
        >
          <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
          <span>{error}</span>
        </motion.div>
      )}

      {success && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className={AUTH_SUCCESS_BANNER}
        >
          <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
          <span>{success}</span>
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

      <p className="mt-6 border-t border-white/10 pt-5 text-center text-xs text-white/60">
        {t("signup.footer.already_have", "Sudah punya akun?")}{" "}
        <Link
          href="/signin"
          className={`rounded-sm font-medium text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFD55C] transition-colors ${FOCUS_RING}`}
        >
          {t("signup.footer.sign_in_here", "Masuk di sini")}
        </Link>
      </p>
    </AuthShell>
  );
}
