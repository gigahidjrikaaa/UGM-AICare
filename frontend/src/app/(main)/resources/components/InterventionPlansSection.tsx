"use client";

import React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { BsChatDots } from "react-icons/bs";
import { FiAlertTriangle, FiArrowRight, FiCheckCircle, FiLock, FiMessageCircle } from "react-icons/fi";

import { PlanCard } from "@/components/resources/PlanCard";
import { FOCUS_RING } from "@/components/ui/a11y";
import { useInterventionPlans } from "@/hooks/useInterventionPlans";
import { useI18n } from "@/i18n/I18nProvider";

function AuthenticatedInterventionPlans() {
  const { t } = useI18n();
  const { data, isLoading, error, refetch } = useInterventionPlans(true);

  const plans = data?.plans || [];
  const hasPlan = plans.length > 0;

  if (isLoading) {
    return (
      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-8 text-center">
        <div className="max-w-md mx-auto space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/10 text-white/75 animate-pulse">
            <FiMessageCircle size={32} aria-hidden="true" />
          </div>
          <p className="text-sm text-white/75">{t("resources.plans.loading")}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-500/10 backdrop-blur-md border border-red-500/30 rounded-xl p-8 text-center">
        <div className="max-w-md mx-auto space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-500/20 text-red-300">
            <FiAlertTriangle size={32} aria-hidden="true" />
          </div>
          <h3 className="text-xl font-semibold text-red-200">{t("resources.plans.error_title")}</h3>
          <p className="text-sm text-red-200/90">
            {error.message || t("resources.plans.error_fallback")}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className={`inline-flex items-center gap-2 px-5 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-200 font-semibold rounded-lg transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
          >
            {t("resources.plans.retry")}
          </button>
        </div>
      </div>
    );
  }

  if (hasPlan) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} onUpdate={refetch} />
        ))}
      </div>
    );
  }

  return (
    <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-8 text-center">
      <div className="max-w-md mx-auto space-y-4">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/10 text-white/75">
          <FiMessageCircle size={32} aria-hidden="true" />
        </div>
        <h3 className="text-xl font-semibold text-white">{t("resources.plans.empty_title")}</h3>
        <p className="text-sm text-white/75 leading-relaxed">{t("resources.plans.empty_desc")}</p>
        <Link
          href="/aika"
          className={`inline-flex items-center gap-2 px-5 py-3 bg-[#FFCA40] hover:bg-[#FFD770] text-[#001D58] font-semibold rounded-lg transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
        >
          <BsChatDots aria-hidden="true" />
          {t("resources.plans.empty_cta")}
          <FiArrowRight aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export const InterventionPlansSection = React.memo(function InterventionPlansSection() {
  const { status } = useSession();
  const { t } = useI18n();

  return (
    <section className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-[#FFCA40]/10 text-[#FFCA40]">
          <FiCheckCircle aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-white">{t("resources.plans.title")}</h2>
          <p className="text-sm text-white/75">{t("resources.plans.desc")}</p>
        </div>
      </div>

      {status === "loading" && (
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-8 text-center">
          <div className="max-w-md mx-auto space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/10 text-white/75 animate-pulse">
              <FiMessageCircle size={32} aria-hidden="true" />
            </div>
            <p className="text-sm text-white/75">{t("resources.plans.checking_session")}</p>
          </div>
        </div>
      )}

      {status === "unauthenticated" && (
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-8 text-center">
          <div className="max-w-md mx-auto space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#FFCA40]/15 text-[#FFCA40]">
              <FiLock size={28} aria-hidden="true" />
            </div>
            <h3 className="text-xl font-semibold text-white">{t("resources.plans.guest_title")}</h3>
            <p className="text-sm text-white/75 leading-relaxed">{t("resources.plans.guest_desc")}</p>
            <Link
              href="/signin?callbackUrl=/resources"
              className={`inline-flex items-center gap-2 px-5 py-3 bg-[#FFCA40] hover:bg-[#FFD770] text-[#001D58] font-semibold rounded-lg transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
            >
              {t("resources.plans.sign_in")}
              <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {status === "authenticated" && <AuthenticatedInterventionPlans />}
    </section>
  );
});
