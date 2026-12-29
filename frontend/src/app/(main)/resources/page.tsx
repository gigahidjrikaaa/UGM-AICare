"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { BsChatDots } from "react-icons/bs";
import {
  FiArrowRight,
  FiBookOpen,
  FiCalendar,
  FiHeart,
  FiPhone,
  FiWind,
} from "react-icons/fi";

import ResourceCard from "@/components/ui/ResourceCard";
import { SanctuaryCard } from "@/components/ui/SanctuaryPrimitives";
import { useI18n } from "@/i18n/I18nProvider";
import { IMMEDIATE_HELP_CONTACTS, UGM_GMC } from "@/lib/crisisContacts";
import {
  FOCUS_RING,
  SANCTUARY_CONTROLS,
  SANCTUARY_EASING,
  SANCTUARY_LAYOUT,
  SANCTUARY_MOTION,
} from "@/lib/designSystem";

import { InterventionPlansSection } from "./components/InterventionPlansSection";
import { PracticeCard } from "./components/PracticeCard";
import { nationalResources, selfGuidedPractices, ugmResources } from "./data";

export default function SupportHubPage() {
  const { locale, t } = useI18n();

  return (
    <div className="relative min-h-screen bg-transparent pt-24 pb-20 text-white">
      <div className={`${SANCTUARY_LAYOUT.container} space-y-16 lg:space-y-20`}>
        <motion.header
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: SANCTUARY_EASING }}
          className="mx-auto max-w-2xl space-y-4 text-center"
        >
          <h1 className="text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            {t("resources.title")}
          </h1>
          <p className="text-base leading-relaxed text-[#EFE6D5]/85 sm:text-lg">
            {t("resources.subtitle")}
          </p>
        </motion.header>

        <SanctuaryCard as="section" accentTop padding="lg">
          <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]">
                <BsChatDots size={22} aria-hidden="true" />
                <span
                  className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[#04112E] bg-[#6EC4A7]"
                  aria-hidden="true"
                />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                  {t("resources.aika_title")}
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                  {t("resources.aika_desc_prefix")}{" "}
                  <span className="font-semibold text-[#FFCA40]">Aika</span>{" "}
                  {t("resources.aika_desc_suffix")}
                </p>
              </div>
            </div>
            <Link href="/aika" className={`${SANCTUARY_CONTROLS.btnPrimary} shrink-0`}>
              <BsChatDots className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t("resources.aika_cta")}</span>
              <FiArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </SanctuaryCard>

        <section
          id="immediate-help"
          className="scroll-mt-20 overflow-hidden rounded-2xl border border-[#E88D72]/30 bg-[#04112E]/90 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]"
        >
          <div className="grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-start">
            <div className="space-y-2 lg:col-span-4">
              <h2 className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-white">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#E88D72]"
                  aria-hidden="true"
                />
                {t("resources.crisis_title")}
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                {t("resources.crisis_desc")}
              </p>
              <p className="pt-1 font-mono text-xs tabular-nums text-slate-400">
                {UGM_GMC.shortName}: {UGM_GMC.displayPhone}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-8">
              {IMMEDIATE_HELP_CONTACTS.map((contact) => {
                const isWhatsApp = Boolean(contact.whatsappHref);
                const href = contact.whatsappHref ?? contact.telHref;
                const phoneLabel = isWhatsApp
                  ? t("resources.contact_whatsapp").replace("{phone}", contact.displayPhone)
                  : t("resources.contact_call").replace("{phone}", contact.displayPhone);
                const extensionHint =
                  locale === "id" ? contact.extensionHintId : contact.extensionHintEn;

                return (
                  <a
                    key={contact.id}
                    href={href}
                    target={isWhatsApp ? "_blank" : undefined}
                    rel={isWhatsApp ? "noopener noreferrer" : undefined}
                    className={`flex min-h-16 flex-col justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#021029]/85 p-4 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E88D72]/50 ${SANCTUARY_MOTION.surface} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold leading-snug text-white">
                        {locale === "id" ? contact.title : contact.shortLabel}
                      </span>
                      {contact.id === "ugm-crisis-center" ? (
                        <FiHeart
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#E88D72]"
                          aria-hidden="true"
                        />
                      ) : (
                        <FiPhone
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#E88D72]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="space-y-0.5">
                      <p className="font-mono text-xs font-semibold tabular-nums text-[#FFCA40]">
                        {phoneLabel}
                      </p>
                      {extensionHint ? (
                        <p className="text-xs text-slate-400">{extensionHint}</p>
                      ) : null}
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        <InterventionPlansSection />

        <section id="self-guided" className="scroll-mt-20 space-y-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#6EC4A7]/25 bg-[#6EC4A7]/12 text-[#6EC4A7]">
              <FiWind className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">
                {t("resources.self_guided_title")}
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                {t("resources.self_guided_desc")}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {selfGuidedPractices.map((practice) => (
              <PracticeCard key={practice.title} {...practice} />
            ))}
          </div>
        </section>

        <section id="professional-support" className="scroll-mt-20 space-y-8">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]">
              <FiBookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">
                {t("resources.pro_title")}
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                {t("resources.pro_desc")}
              </p>
            </div>
          </div>

          <div className="space-y-10">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white">
                {t("resources.on_campus")}
              </h3>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {ugmResources.map((resource) => (
                  <ResourceCard key={resource.name} {...resource} />
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white">
                {t("resources.national")}
              </h3>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {nationalResources.map((resource) => (
                  <ResourceCard key={resource.name} {...resource} />
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="workshops" className="scroll-mt-20 space-y-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]">
              <FiCalendar className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">
                {t("resources.workshops_title")}
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                {t("resources.workshops_desc")}
              </p>
            </div>
          </div>

          <a
            href="https://hpu.ugm.ac.id"
            target="_blank"
            rel="noopener noreferrer"
            className={`block rounded-2xl border border-white/10 bg-[#04112E]/90 p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)] [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#8BB8E8]/40 ${SANCTUARY_MOTION.surface} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-2xl space-y-1.5">
                <h3 className="text-lg font-semibold text-white">
                  {t("resources.hpu_title")}
                </h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  {t("resources.hpu_desc")}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#8BB8E8]">
                {t("resources.hpu_cta")}
                <FiArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </a>
        </section>
      </div>
    </div>
  );
}
