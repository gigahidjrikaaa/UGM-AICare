"use client";

import { motion } from "framer-motion";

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
    <div className="min-h-screen bg-linear-to-b from-[#001D58] to-[#00308F] pt-24 pb-10 px-4 sm:px-6 relative">
      <div className="max-w-5xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
            How your <span className="text-[#FFCA40]">data</span> is protected
          </h1>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            We implement industry-leading privacy technologies to protect your mental health data
          </p>
        </motion.div>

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
