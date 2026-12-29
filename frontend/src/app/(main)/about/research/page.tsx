"use client";

import { motion } from "framer-motion";

import { SANCTUARY_EASING, SANCTUARY_LAYOUT } from "@/lib/designSystem";

import {
  ClinicalGovernanceSection,
  CollaborationSection,
  DsrFrameworkSection,
  PublicationsSection,
  ResearchQuestionsSection,
  ResearchTeamSection,
} from "./components/ResearchSections";

export default function AboutResearchPage() {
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
            Research <span className="text-[#FFCA40]">&amp; Team</span>
          </h1>
          <p className="text-base leading-relaxed text-[#EFE6D5]/85 sm:text-lg">
            How the platform is built, evaluated, and measured.
          </p>
        </motion.header>

        <DsrFrameworkSection />
        <ResearchQuestionsSection />
        <ClinicalGovernanceSection />
        <ResearchTeamSection />
        <PublicationsSection />
        <CollaborationSection />
      </div>
    </div>
  );
}
