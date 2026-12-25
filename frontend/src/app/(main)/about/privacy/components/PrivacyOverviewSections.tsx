"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  FiCheck,
  FiEye,
  FiEyeOff,
  FiLock,
  FiShield,
  FiUserCheck,
} from "react-icons/fi";
import { FaUserShield } from "react-icons/fa";

import {
  ENCRYPTION_GUARANTEES,
  EXPLICIT_OPT_INS,
  WHAT_YOU_CAN_DO,
  WHAT_YOU_CAN_SEE,
  WITHDRAWAL_ITEMS,
} from "../data";

const PRIVACY_PRINCIPLES = [
  {
    icon: <FiEyeOff />,
    title: "Privacy by Design",
    description: "Privacy is built into every feature from the ground up, not added as an afterthought.",
  },
  {
    icon: <FiUserCheck />,
    title: "You Own Your Data",
    description: "Your conversations, affective check-ins, and journals belong to you. Export or delete them anytime.",
  },
  {
    icon: <FiLock />,
    title: "No Data Selling",
    description: "We never sell, rent, or share your personal data with third parties. Ever.",
  },
];

export function PrivacyCommitmentSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.1 }}
      className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 md:p-12 mb-12"
    >
      <h2 className="text-3xl font-bold text-white mb-8 text-center">Our Privacy Commitment</h2>

      <div className="grid md:grid-cols-3 gap-6">
        {PRIVACY_PRINCIPLES.map((principle, idx) => (
          <motion.div
            key={principle.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + idx * 0.1 }}
            className="bg-white/5 rounded-xl p-6 border border-white/10 text-center"
          >
            <div className="w-16 h-16 bg-[#FFCA40]/20 rounded-full flex items-center justify-center mx-auto mb-4 text-[#FFCA40] text-3xl">
              {principle.icon}
            </div>
            <h3 className="text-xl font-bold text-white mb-3">{principle.title}</h3>
            <p className="text-white/70">{principle.description}</p>
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}

export function TechnicalSafeguardsSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 md:p-12 mb-12"
    >
      <h2 className="text-3xl font-bold text-white mb-8">Technical Safeguards</h2>

      <div className="space-y-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white/5 rounded-xl p-6 border border-white/10"
        >
          <div className="flex items-start gap-4 mb-4">
            <div className="w-12 h-12 bg-[#FFCA40]/20 rounded-lg flex items-center justify-center shrink-0">
              <FaUserShield className="text-[#FFCA40] text-2xl" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-white mb-2">Differential Privacy (ε-δ)</h3>
              <p className="text-white/70">
                Our analytics system adds calibrated mathematical noise to prevent individual identification, even if an attacker has access to other datasets.
              </p>
            </div>
          </div>
          <div className="bg-white/5 rounded-lg p-4 border border-white/10">
            <p className="text-white/60 text-sm font-mono">
              ε (epsilon) = 0.1 | δ (delta) = 1e-5
            </p>
            <p className="text-white/70 text-sm mt-2">
              This means there&apos;s less than 0.001% chance of your individual data being identified, even in aggregated statistics.
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white/5 rounded-xl p-6 border border-white/10"
        >
          <div className="flex items-start gap-4 mb-4">
            <div className="w-12 h-12 bg-[#FFCA40]/20 rounded-lg flex items-center justify-center shrink-0">
              <FiEye className="text-[#FFCA40] text-2xl" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-white mb-2">K-Anonymity (k ≥ 5)</h3>
              <p className="text-white/70">
                All aggregated reports require at least 5 similar records before displaying data. If fewer exist, the data is suppressed entirely.
              </p>
            </div>
          </div>
          <div className="bg-white/5 rounded-lg p-4 border border-white/10">
            <p className="text-white/70 text-sm">
              <strong className="text-white">Example:</strong> If only 3 students from Computer Science reported anxiety this week, that statistic won&apos;t be shown to protect individual privacy.
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white/5 rounded-xl p-6 border border-white/10"
        >
          <div className="flex items-start gap-4 mb-4">
            <div className="w-12 h-12 bg-[#FFCA40]/20 rounded-lg flex items-center justify-center shrink-0">
              <FiShield className="text-[#FFCA40] text-2xl" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-white mb-2">Automatic PII Redaction</h3>
              <p className="text-white/70">
                Our Safety Triage Agent automatically detects and redacts personally identifiable information (names, addresses, phone numbers) from logs and analytics.
              </p>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white/5 rounded-lg p-4 border border-white/10">
              <p className="text-red-400 text-sm font-semibold mb-2">Before redaction:</p>
              <p className="text-white/60 text-sm font-mono">
                &quot;My name is Budi and I live at Jl. Kaliurang 123...&quot;
              </p>
            </div>
            <div className="bg-white/5 rounded-lg p-4 border border-white/10">
              <p className="text-green-400 text-sm font-semibold mb-2">After redaction:</p>
              <p className="text-white/60 text-sm font-mono">
                &quot;My name is [NAME] and I live at [ADDRESS]...&quot;
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white/5 rounded-xl p-6 border border-white/10"
        >
          <div className="flex items-start gap-4 mb-4">
            <div className="w-12 h-12 bg-[#FFCA40]/20 rounded-lg flex items-center justify-center shrink-0">
              <FiLock className="text-[#FFCA40] text-2xl" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-white mb-2">Encryption at Rest and in Transit</h3>
              <p className="text-white/70">
                All conversations, affective check-ins, and journal data are encrypted at rest (AES-256) and in transit (TLS 1.3).
              </p>
            </div>
          </div>
          <ul className="space-y-2">
            {ENCRYPTION_GUARANTEES.map((item) => (
              <li key={item} className="flex items-center gap-2 text-white/70">
                <FiCheck className="text-[#FFCA40] shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </motion.section>
  );
}

export function ConsentControlSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.3 }}
      className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 md:p-12 mb-12"
    >
      <h2 className="text-3xl font-bold text-white mb-8">Consent &amp; Control</h2>

      <div className="space-y-6">
        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <h3 className="text-xl font-bold text-white mb-3">Explicit Opt-In</h3>
          <p className="text-white/70 mb-4">
            We never assume consent. Every data use case requires your explicit permission through clear, jargon-free explanations.
          </p>
          <div className="flex flex-wrap gap-3">
            {EXPLICIT_OPT_INS.map((item) => (
              <span key={item} className="px-4 py-2 bg-[#FFCA40]/10 text-[#FFCA40] rounded-full text-sm border border-[#FFCA40]/20">
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <h3 className="text-xl font-bold text-white mb-3">Withdrawal Workflows</h3>
          <p className="text-white/70 mb-4">
            Changed your mind? You can withdraw consent at any time, and we&apos;ll stop using your data within 24 hours.
          </p>
          <ul className="space-y-2">
            {WITHDRAWAL_ITEMS.map((item) => (
              <li key={item} className="flex items-center gap-2 text-white/70">
                <div className="w-1.5 h-1.5 bg-[#FFCA40] rounded-full shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <h3 className="text-xl font-bold text-white mb-3">Transparency &amp; Audit</h3>
          <p className="text-white/70 mb-4">
            View your complete data history, consent logs, and access records anytime from your account settings.
          </p>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white/10 rounded-lg p-4">
              <p className="text-white font-semibold mb-2">What you can see:</p>
              <ul className="space-y-1 text-sm text-white/70">
                {WHAT_YOU_CAN_SEE.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <p className="text-white font-semibold mb-2">What you can do:</p>
              <ul className="space-y-1 text-sm text-white/70">
                {WHAT_YOU_CAN_DO.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
