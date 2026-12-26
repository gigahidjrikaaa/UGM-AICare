"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { FOCUS_RING } from "@/components/ui/a11y";
import {
  FiAward,
  FiBookOpen,
  FiCheckCircle,
  FiTarget,
  FiTrendingUp,
  FiUsers,
} from "react-icons/fi";
import { FaGraduationCap } from "react-icons/fa";

import {
  CLINICAL_OVERSIGHT_ITEMS,
  DSR_STAGES,
  HARM_MITIGATION_LEFT,
  HARM_MITIGATION_RIGHT,
  IRB_ITEMS,
  OPEN_SOURCE_COMPONENTS,
  RESEARCH_QUESTIONS,
} from "../data";

export function DsrFrameworkSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.1 }}
      className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 md:p-12 mb-12"
    >
      <div className="flex items-center gap-4 mb-8">
        <div className="w-16 h-16 bg-[#FFCA40]/20 rounded-2xl flex items-center justify-center">
          <FiTarget className="text-[#FFCA40] text-3xl" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-white">Design Science Research (DSR)</h2>
          <p className="text-white/70">6 iterative stages of development and evaluation</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {DSR_STAGES.map((stage, idx) => (
          <motion.div
            key={stage.stage}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + idx * 0.1 }}
            className="bg-white/5 rounded-xl p-6 border border-white/10 hover:bg-white/10 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
          >
            <div className="flex items-center gap-3 mb-4">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-[#001D58] font-bold ${stage.badgeBgClass}`}
              >
                {stage.stage}
              </div>
              <h3 className="text-lg font-bold text-white">{stage.title}</h3>
            </div>
            <p className="text-white/70 text-sm">{stage.description}</p>
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}

export function ResearchQuestionsSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 md:p-12 mb-12"
    >
      <h2 className="text-3xl font-bold text-white mb-8">Core Research Questions</h2>

      <div className="space-y-6">
        {RESEARCH_QUESTIONS.map((rq, idx) => (
          <motion.div
            key={rq.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + idx * 0.1 }}
            className="bg-white/5 rounded-xl p-6 border border-white/10"
          >
            <div className="flex items-start gap-4 mb-4">
              <div className="px-3 py-1 bg-[#FFCA40]/20 text-[#FFCA40] rounded-lg font-bold text-sm border border-[#FFCA40]/30 flex-shrink-0">
                {rq.id}
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-white mb-2">{rq.question}</h3>
                <p className="text-white/70 mb-3">
                  <strong className="text-white">Hypothesis:</strong> {rq.hypothesis}
                </p>
                <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                  <p className="text-white/60 text-sm font-semibold mb-2">Methods:</p>
                  <ul className="space-y-1">
                    {rq.methods.map((method) => (
                      <li key={method} className="flex items-center gap-2 text-white/70 text-sm">
                        <div className="w-1 h-1 bg-[#FFCA40] rounded-full flex-shrink-0" />
                        {method}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}

export function ClinicalGovernanceSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.3 }}
      className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 md:p-12 mb-12"
    >
      <h2 className="text-3xl font-bold text-white mb-8">Clinical Governance & Ethics</h2>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <div className="flex items-center gap-3 mb-4">
            <FiAward className="text-[#FFCA40] text-3xl" />
            <h3 className="text-2xl font-bold text-white">IRB Approval</h3>
          </div>
          <p className="text-white/70 mb-4">
            All research protocols have been reviewed and approved by Universitas Gadjah Mada&apos;s Institutional Review Board (IRB).
          </p>
          <ul className="space-y-2">
            {IRB_ITEMS.map((item) => (
              <li key={item} className="flex items-center gap-2 text-white/70 text-sm">
                <FiCheckCircle className="text-[#FFCA40] flex-shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <div className="flex items-center gap-3 mb-4">
            <FiUsers className="text-[#FFCA40] text-3xl" />
            <h3 className="text-2xl font-bold text-white">Clinical Oversight</h3>
          </div>
          <p className="text-white/70 mb-4">
            Licensed mental health professionals provide ongoing supervision and quality assurance for AI-generated interventions.
          </p>
          <ul className="space-y-2">
            {CLINICAL_OVERSIGHT_ITEMS.map((item) => (
              <li key={item} className="flex items-center gap-2 text-white/70 text-sm">
                <FiCheckCircle className="text-[#FFCA40] flex-shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 bg-gradient-to-r from-[#FFCA40]/10 to-[#FFB700]/10 rounded-xl p-6 border border-[#FFCA40]/20">
        <h3 className="text-xl font-bold text-white mb-3">Harm Mitigation</h3>
        <p className="text-white/70 mb-4">
          We prioritize student safety above all else. Our harm mitigation protocols include:
        </p>
        <div className="grid md:grid-cols-2 gap-4">
          <ul className="space-y-2">
            {HARM_MITIGATION_LEFT.map((item) => (
              <li key={item} className="flex items-start gap-2 text-white/70 text-sm">
                <div className="w-1.5 h-1.5 bg-[#FFCA40] rounded-full mt-2 flex-shrink-0" />
                {item}
              </li>
            ))}
          </ul>
          <ul className="space-y-2">
            {HARM_MITIGATION_RIGHT.map((item) => (
              <li key={item} className="flex items-start gap-2 text-white/70 text-sm">
                <div className="w-1.5 h-1.5 bg-[#FFCA40] rounded-full mt-2 flex-shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </motion.section>
  );
}

const TEAM_GROUPS = [
  {
    role: "Principal Investigators",
    icon: <FaGraduationCap />,
    members: [
      "Faculty from Computer Science",
      "Faculty from Psychology",
      "Faculty from Public Health",
    ],
  },
  {
    role: "Clinical Advisors",
    icon: <FiUsers />,
    members: [
      "Licensed Clinical Counselors",
      "UGM Counseling Center Staff",
      "Psychiatry Consultants",
    ],
  },
  {
    role: "Development Team",
    icon: <FiTrendingUp />,
    members: [
      "AI/ML Engineers",
      "Full-Stack Developers",
      "UX/UI Designers",
    ],
  },
];

export function ResearchTeamSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.4 }}
      className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 md:p-12 mb-12"
    >
      <h2 className="text-3xl font-bold text-white mb-8 text-center">Research Team</h2>

      <div className="grid md:grid-cols-3 gap-6">
        {TEAM_GROUPS.map((group, idx) => (
          <motion.div
            key={group.role}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 + idx * 0.1 }}
            className="bg-white/5 rounded-xl p-6 border border-white/10 text-center"
          >
            <div className="w-16 h-16 bg-[#FFCA40]/20 rounded-full flex items-center justify-center mx-auto mb-4 text-[#FFCA40] text-3xl">
              {group.icon}
            </div>
            <h3 className="text-xl font-bold text-white mb-4">{group.role}</h3>
            <ul className="space-y-2">
              {group.members.map((member) => (
                <li key={member} className="text-white/70 text-sm">
                  {member}
                </li>
              ))}
            </ul>
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}

export function PublicationsSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.5 }}
      className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 md:p-12 mb-12"
    >
      <div className="flex items-center gap-4 mb-8">
        <div className="w-16 h-16 bg-[#FFCA40]/20 rounded-2xl flex items-center justify-center">
          <FiBookOpen className="text-[#FFCA40] text-3xl" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-white">Publications & Presentations</h2>
          <p className="text-white/70">Sharing our findings with the research community</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <div className="flex items-start justify-between mb-3">
            <h3 className="text-lg font-bold text-white">Journal Articles</h3>
            <span className="px-3 py-1 bg-[#FFCA40]/20 text-[#FFCA40] rounded-full text-xs border border-[#FFCA40]/30">
              Upcoming
            </span>
          </div>
          <ul className="space-y-2">
            <li className="text-white/70 text-sm">
              &quot;AI-Powered Safety Agent Frameworks for University Mental Health: A Design Science Approach&quot; (in preparation)
            </li>
            <li className="text-white/70 text-sm">
              &quot;Differential Privacy in Mental Health Analytics: Balancing Insights and Individual Privacy&quot; (under review)
            </li>
          </ul>
        </div>

        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <div className="flex items-start justify-between mb-3">
            <h3 className="text-lg font-bold text-white">Conference Presentations</h3>
            <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs border border-green-500/30">
              Accepted
            </span>
          </div>
          <ul className="space-y-2">
            <li className="text-white/70 text-sm">
              ACM CHI 2025 Workshop on AI for Mental Health
            </li>
            <li className="text-white/70 text-sm">
              International Conference on Design Science Research (DESRIST) 2025
            </li>
          </ul>
        </div>

        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <div className="flex items-start justify-between mb-3">
            <h3 className="text-lg font-bold text-white">Open Source</h3>
            <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs border border-blue-500/30">
              Available
            </span>
          </div>
          <p className="text-white/70 text-sm mb-3">
            Key components of UGM-AICare are open-sourced to benefit the research community:
          </p>
          <div className="flex flex-wrap gap-2">
            {OPEN_SOURCE_COMPONENTS.map((component) => (
              <span key={component} className="px-3 py-1.5 bg-[#FFCA40]/10 text-[#FFCA40] rounded-lg text-xs border border-[#FFCA40]/20">
                {component}
              </span>
            ))}
          </div>
        </div>
      </div>
    </motion.section>
  );
}

export function CollaborationSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.6 }}
      className="bg-gradient-to-r from-[#FFCA40]/20 to-[#FFB700]/20 backdrop-blur-xl rounded-2xl p-8 border border-[#FFCA40]/30 text-center mb-12"
    >
      <h2 className="text-3xl font-bold text-white mb-4">
        Interested in Collaborating?
      </h2>
      <p className="text-white/80 mb-6 max-w-2xl mx-auto">
        We welcome partnerships with researchers, universities, and mental health organizations. The source code is public on GitHub.
      </p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link
          href="https://github.com/gigahidjrikaaa/UGM-AICare"
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center justify-center px-8 py-3 bg-gradient-to-r from-[#FFCA40] to-[#FFB700] text-[#001D58] rounded-full font-bold shadow-lg transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.03] active:scale-[0.98] ${FOCUS_RING}`}
        >
          View on GitHub
        </Link>
        <Link
          href="/about"
          className={`inline-flex items-center justify-center px-8 py-3 bg-white/10 backdrop-blur-md text-white rounded-full font-semibold border border-white/20 hover:bg-white/20 transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.03] active:scale-[0.98] ${FOCUS_RING}`}
        >
          Back to About
        </Link>
      </div>
    </motion.section>
  );
}
