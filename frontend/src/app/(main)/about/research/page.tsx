"use client";

import { motion } from "framer-motion";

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
    <div className="min-h-screen bg-gradient-to-b from-[#001D58] to-[#00308F] pt-24 pb-10 px-4 sm:px-6 relative">
      <div className="max-w-6xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
            Research <span className="text-[#FFCA40]">&amp; Team</span>
          </h1>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            How the platform is built, evaluated, and measured
          </p>
        </motion.div>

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
