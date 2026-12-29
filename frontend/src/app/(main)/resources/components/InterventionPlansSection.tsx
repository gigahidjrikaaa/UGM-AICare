"use client";

import React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { BsChatDots } from "react-icons/bs";
import {
  FiAlertTriangle,
  FiArrowRight,
  FiCheckCircle,
  FiLock,
  FiMessageCircle,
} from "react-icons/fi";

import { PlanCard } from "@/components/resources/PlanCard";
import {
  SanctuaryAlert,
  SanctuaryButton,
  SanctuaryCard,
} from "@/components/ui/SanctuaryPrimitives";
import { useInterventionPlans } from "@/hooks/useInterventionPlans";
import { useI18n } from "@/i18n/I18nProvider";
import { SANCTUARY_CONTROLS } from "@/lib/designSystem";

function AuthenticatedInterventionPlans() {
  const { t } = useI18n();
  const { data, isLoading, error, refetch } = useInterventionPlans(true);

  const plans = data?.plans || [];
  const hasPlan = plans.length > 0;

  if (isLoading) {
    return (
      <SanctuaryCard padding="lg" className="text-center">
        <div className="mx-auto max-w-md space-y-3" role="status" aria-live="polite">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#8BB8E8]/12 text-[#8BB8E8]">
            <FiMessageCircle size={22} className="animate-pulse motion-reduce:animate-none" aria-hidden="true" />
          </div>
          <p className="text-sm text-slate-300">{t("resources.plans.loading")}</p>
        </div>
      </SanctuaryCard>
    );
  }

  if (error) {
    return (
      <SanctuaryCard padding="md">
        <SanctuaryAlert tone="terracotta" className="flex-col items-center text-center sm:flex-row sm:items-start sm:text-left">
          <FiAlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E88D72]" aria-hidden="true" />
          <div className="flex-1 space-y-1">
            <h3 className="text-sm font-semibold text-white">
              {t("resources.plans.error_title")}
            </h3>
            <p className="text-sm text-[#F7C6B6]">
              {error.message || t("resources.plans.error_fallback")}
            </p>
          </div>
          <SanctuaryButton
            variant="terracotta"
            size="sm"
            onClick={() => refetch()}
            className="shrink-0"
          >
            {t("resources.plans.retry")}
          </SanctuaryButton>
        </SanctuaryAlert>
      </SanctuaryCard>
    );
  }

  if (hasPlan) {
    return (
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} onUpdate={refetch} />
        ))}
      </div>
    );
  }

  return (
    <SanctuaryCard padding="lg" className="text-center">
      <div className="mx-auto max-w-md space-y-4">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]">
          <FiMessageCircle size={22} aria-hidden="true" />
        </div>
        <h3 className="text-lg font-semibold text-white">
          {t("resources.plans.empty_title")}
        </h3>
        <p className="text-sm leading-relaxed text-slate-300">
          {t("resources.plans.empty_desc")}
        </p>
        <div className="pt-1">
          <Link href="/aika" className={SANCTUARY_CONTROLS.btnPrimary}>
            <BsChatDots className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("resources.plans.empty_cta")}</span>
            <FiArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </SanctuaryCard>
  );
}

export const InterventionPlansSection = React.memo(function InterventionPlansSection() {
  const { status } = useSession();
  const { t } = useI18n();

  return (
    <section id="intervention-plans" className="scroll-mt-20 space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]">
          <FiCheckCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            {t("resources.plans.title")}
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            {t("resources.plans.desc")}
          </p>
        </div>
      </div>

      {status === "loading" ? (
        <SanctuaryCard padding="lg" className="text-center">
          <div className="mx-auto max-w-md space-y-3" role="status" aria-live="polite">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#8BB8E8]/12 text-[#8BB8E8]">
              <FiMessageCircle size={22} className="animate-pulse motion-reduce:animate-none" aria-hidden="true" />
            </div>
            <p className="text-sm text-slate-300">
              {t("resources.plans.checking_session")}
            </p>
          </div>
        </SanctuaryCard>
      ) : null}

      {status === "unauthenticated" ? (
        <SanctuaryCard padding="lg" className="text-center">
          <div className="mx-auto max-w-md space-y-4">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]">
              <FiLock size={22} aria-hidden="true" />
            </div>
            <h3 className="text-lg font-semibold text-white">
              {t("resources.plans.guest_title")}
            </h3>
            <p className="text-sm leading-relaxed text-slate-300">
              {t("resources.plans.guest_desc")}
            </p>
            <div className="pt-1">
              <Link
                href="/signin?callbackUrl=/resources"
                className={SANCTUARY_CONTROLS.btnPrimary}
              >
                <span>{t("resources.plans.sign_in")}</span>
                <FiArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </SanctuaryCard>
      ) : null}

      {status === "authenticated" ? <AuthenticatedInterventionPlans /> : null}
    </section>
  );
});
