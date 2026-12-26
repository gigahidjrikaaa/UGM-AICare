"use client";

import React from "react";
import Link from "next/link";
import { BsChatDots } from "react-icons/bs";
import {
  FiAlertTriangle,
  FiArrowRight,
  FiBookOpen,
  FiHeart,
  FiMessageCircle,
  FiMonitor,
  FiPhone,
} from "react-icons/fi";

import { FOCUS_RING } from "@/components/ui/a11y";
import ResourceCard from "@/components/ui/ResourceCard";
import { useI18n } from "@/i18n/I18nProvider";
import { IMMEDIATE_HELP_CONTACTS } from "@/lib/crisisContacts";

import { InterventionPlansSection } from "./components/InterventionPlansSection";
import { PracticeCard } from "./components/PracticeCard";
import { nationalResources, selfGuidedPractices, ugmResources } from "./data";

export default function SupportHubPage() {
  const { locale, t } = useI18n();

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#00143D]/70 via-[#001D58]/50 to-[#00143D]/70 text-white">
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12 sm:pb-16 space-y-16">
        <header className="space-y-6 text-center">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
            {t("resources.title")}
          </h1>
          <p className="text-base sm:text-lg text-white/80 max-w-2xl mx-auto">
            {t("resources.subtitle")}
          </p>
        </header>

        <section className="bg-gradient-to-r from-[#001D58]/85 to-[#003580]/80 backdrop-blur-md border-2 border-[#FFCA40]/30 rounded-2xl p-6 sm:p-8 shadow-2xl shadow-[#FFCA40]/10">
          <div className="flex flex-col md:flex-row gap-6 items-center">
            <div className="flex-shrink-0">
              <div className="relative">
                <div className="absolute inset-0 bg-[#FFCA40] blur-xl opacity-30 rounded-full" />
                <div className="relative p-4 bg-[#FFCA40] rounded-2xl">
                  <BsChatDots size={32} className="text-[#001D58]" aria-hidden="true" />
                </div>
              </div>
            </div>
            <div className="flex-1 text-center md:text-left">
              <h2 className="text-2xl font-bold text-white mb-2 flex items-center justify-center md:justify-start gap-2">
                <FiMessageCircle className="text-[#FFCA40]" aria-hidden="true" />
                {t("resources.aika_title")}
              </h2>
              <p className="text-white/85 text-sm sm:text-base leading-relaxed">
                {t("resources.aika_desc_prefix")}{" "}
                <span className="font-semibold text-[#FFCA40]">Aika</span>{" "}
                {t("resources.aika_desc_suffix")}
              </p>
            </div>
            <div className="flex-shrink-0">
              <Link
                href="/aika"
                className={`group relative inline-flex items-center gap-3 px-6 py-4 bg-[#FFCA40] hover:bg-[#FFD770] text-[#001D58] font-bold rounded-xl shadow-lg shadow-[#FFCA40]/30 hover:shadow-[#FFCA40]/50 transition-[transform,background-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.03] active:scale-[0.98] ${FOCUS_RING}`}
              >
                <BsChatDots size={20} aria-hidden="true" />
                <span>{t("resources.aika_cta")}</span>
                <FiArrowRight
                  className="group-hover:translate-x-1 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </section>

        <section
          className="bg-red-700/85 border border-red-400/60 backdrop-blur-md rounded-2xl p-6 sm:p-7 shadow-xl text-white flex flex-col sm:flex-row gap-5"
          id="immediate-help"
        >
          <div className="sm:w-1/4 flex items-start gap-3">
            <div className="p-3 bg-red-600/85 rounded-xl shadow-inner shrink-0">
              <FiAlertTriangle size={28} className="text-white" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">{t("resources.crisis_title")}</h2>
              <p className="text-sm text-red-50/95 mt-1">{t("resources.crisis_desc")}</p>
            </div>
          </div>
          <div className="sm:w-3/4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
                  className={`flex items-center justify-between px-4 py-3 bg-white/15 hover:bg-white/25 rounded-xl transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-white/15 shrink-0">
                      {contact.id === "ugm-crisis-center" ? (
                        <FiHeart aria-hidden="true" />
                      ) : (
                        <FiPhone aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{contact.shortLabel}</p>
                      <p className="text-xs text-red-50/95 tabular-nums">{phoneLabel}</p>
                      {extensionHint && (
                        <p className="text-[11px] text-red-50/90">{extensionHint}</p>
                      )}
                    </div>
                  </div>
                  <FiArrowRight className="shrink-0" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        </section>

        <InterventionPlansSection />

        <section className="space-y-6" id="self-guided">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#FFCA40]/10 text-[#FFCA40]">
              <FiMonitor aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-white">
                {t("resources.self_guided_title")}
              </h2>
              <p className="text-sm text-white/75">{t("resources.self_guided_desc")}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {selfGuidedPractices.map((practice) => (
              <PracticeCard key={practice.title} {...practice} />
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#FFCA40]/10 text-[#FFCA40]">
              <FiBookOpen aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-white">{t("resources.pro_title")}</h2>
              <p className="text-sm text-white/75">{t("resources.pro_desc")}</p>
            </div>
          </div>
          <div className="space-y-10">
            <div>
              <h3 className="text-lg font-semibold text-white/90 mb-4">
                {t("resources.on_campus")}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {ugmResources.map((resource) => (
                  <ResourceCard key={resource.name} {...resource} />
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white/90 mb-4">
                {t("resources.national")}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {nationalResources.map((resource) => (
                  <ResourceCard key={resource.name} {...resource} />
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#FFCA40]/10 text-[#FFCA40]">
              <FiBookOpen aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-white">
                {t("resources.workshops_title")}
              </h2>
              <p className="text-sm text-white/75">{t("resources.workshops_desc")}</p>
            </div>
          </div>
          <a
            href="https://hpu.ugm.ac.id"
            target="_blank"
            rel="noopener noreferrer"
            className={`block p-5 bg-white/5 backdrop-blur-md border border-white/10 rounded-xl hover:bg-white/10 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
          >
            <h3 className="text-lg font-semibold text-white">{t("resources.hpu_title")}</h3>
            <p className="text-sm text-white/80 leading-relaxed mt-1">{t("resources.hpu_desc")}</p>
            <span className="text-xs text-[#FFCA40] inline-flex items-center mt-3">
              {t("resources.hpu_cta")} <FiArrowRight className="ml-1" aria-hidden="true" />
            </span>
          </a>
        </section>
      </div>
    </div>
  );
}
