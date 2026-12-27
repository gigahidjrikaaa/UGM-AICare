"use client";

import { motion } from "framer-motion";
import { useI18n } from "@/i18n/I18nProvider";
import { FiCheck } from "@/icons";

interface SignupProgressProps {
  currentStep: number;
  totalSteps: number;
  stepLabels?: string[];
}

export default function SignupProgress({
  currentStep,
  totalSteps,
  stepLabels = ["Akun", "Pribadi", "Akademik", "Preferensi"],
}: SignupProgressProps) {
  const { t } = useI18n();
  const progress = Math.min(Math.max(currentStep / totalSteps, 0), 1);
  const activeLabel = stepLabels[currentStep - 1] ?? "";

  return (
    <div className="mb-6 w-full">
      <div className="mb-2.5 flex items-baseline justify-between gap-2 text-xs">
        <span className="font-medium text-white/60 tabular-nums">
          {t("auth.signup.step_counter_prefix", "Langkah")}{" "}
          <span className="font-semibold text-[#FFCA40]">{currentStep}</span>{" "}
          {t("auth.signup.step_counter_of", "dari")} {totalSteps}
        </span>
        <span className="font-medium text-white/85">{activeLabel}</span>
      </div>

      {/* GPU-composited hairline progress track */}
      <div
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={totalSteps}
        aria-valuenow={currentStep}
        aria-label={activeLabel}
        className="h-1 w-full overflow-hidden rounded-full bg-white/10"
      >
        <motion.div
          initial={false}
          animate={{ scaleX: progress }}
          transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
          className="h-full w-full origin-left rounded-full bg-[#FFCA40]"
        />
      </div>

      {/* Minimal 4-column step indicators */}
      <ol className="mt-3 grid grid-cols-4 gap-2">
        {Array.from({ length: totalSteps }).map((_, index) => {
          const stepNumber = index + 1;
          const isCompleted = stepNumber < currentStep;
          const isCurrent = stepNumber === currentStep;
          const label = stepLabels[index] ?? `${stepNumber}`;
          const formatted = String(stepNumber).padStart(2, "0");

          return (
            <li
              key={stepNumber}
              aria-current={isCurrent ? "step" : undefined}
              className="flex min-w-0 items-center gap-1.5"
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold tabular-nums transition-[background-color,border-color,color] duration-200 ${
                  isCompleted
                    ? "border-[#FFCA40] bg-[#FFCA40] text-[#001D58]"
                    : isCurrent
                      ? "border-[#FFCA40] bg-[#FFCA40]/15 text-[#FFCA40]"
                      : "border-white/15 bg-transparent text-white/40"
                }`}
              >
                {isCompleted ? (
                  <FiCheck className="h-3 w-3" aria-hidden="true" />
                ) : (
                  formatted
                )}
              </span>
              <span
                className={`hidden truncate text-[11px] sm:inline transition-colors duration-200 ${
                  isCurrent
                    ? "font-medium text-white"
                    : isCompleted
                      ? "text-white/70"
                      : "text-white/40"
                }`}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
