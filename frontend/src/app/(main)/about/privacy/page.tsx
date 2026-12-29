"use client";

import { motion } from "framer-motion";

import { SANCTUARY_EASING, SANCTUARY_LAYOUT } from "@/lib/designSystem";

import {
  ComplianceOversightSection,
  DataRetentionSection,
  PrivacyCtaSection,
} from "./components/PrivacyGovernanceSections";
import {
  ConsentControlSection,
  PrivacyCommitmentSection,
  TechnicalSafeguardsSection,
} from "./components/PrivacyOverviewSections";

export default function AboutPrivacyPage() {
  return (
    <div className="relative min-h-screen bg-transparent pt-24 pb-20 text-white">
      <div className={`${SANCTUARY_LAYOUT.container} space-y-16 lg:space-y-20`}>
        <motion.header
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: SANCTUARY_EASING }}
          className="mx-auto max-w-2xl space-y-4 text-center"
        >
          <h1 className="text-balance text-3xl font-bold tracking-tight text-white sm:text-5xl">
            How your <span className="text-[#FFCA40]">data</span> is protected
          </h1>
          <p className="text-base leading-relaxed text-[#EFE6D5]/85 sm:text-lg">
            Technical safeguards, explicit opt-in consent, and clear retention rules for student mental health data.
          </p>
        </motion.header>

        <PrivacyCommitmentSection />
        <TechnicalSafeguardsSection />
        <ConsentControlSection />
        <DataRetentionSection />
        <ComplianceOversightSection />
        <PrivacyCtaSection />
      </div>
    </div>
  );
}
