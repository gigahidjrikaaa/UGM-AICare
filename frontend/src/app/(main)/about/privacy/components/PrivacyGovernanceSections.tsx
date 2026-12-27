"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { FiAlertTriangle, FiClipboard, FiGlobe, FiShield } from "react-icons/fi";

const COMPLIANCE_ITEMS = [
  {
    title: "Indonesia UU PDP Alignment",
    description:
      "Designed in alignment with Indonesia's Personal Data Protection Law — UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP) — covering lawful consent, data minimization, and user rights.",
    icon: <FiGlobe />,
  },
  {
    title: "Research Ethics Guidelines",
    description: "The study follows UGM's research ethics guidelines: participation is voluntary, and consent is collected before any data use.",
    icon: <FiClipboard />,
  },
  {
    title: "Security Practices",
    description: "Encryption, least-privilege access, and dependency updates are part of the development process.",
    icon: <FiShield />,
  },
  {
    title: "Incident Response Plan",
    description: "If a breach ever affects this platform, the goal is to notify affected users within 72 hours with clear remediation steps.",
    icon: <FiAlertTriangle />,
  },
];

export function DataRetentionSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.4 }}
      className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 md:p-12 mb-12"
    >
      <h2 className="text-3xl font-bold text-white mb-8">Data Retention &amp; Deletion</h2>

      <div className="space-y-4">
        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-white">Active Account Data</h3>
            <span className="px-4 py-1.5 bg-green-500/20 text-green-400 rounded-full text-sm border border-green-500/30">
              Retained indefinitely
            </span>
          </div>
          <p className="text-white/70">
            Your conversations, affective check-ins, and journals are kept as long as your account is active, so you can reference them anytime.
          </p>
        </div>

        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-white">Inactive Account Data</h3>
            <span className="px-4 py-1.5 bg-yellow-500/20 text-yellow-400 rounded-full text-sm border border-yellow-500/30">
              Deleted after 24 months
            </span>
          </div>
          <p className="text-white/70">
            If you don&apos;t log in for 2 years, we&apos;ll send reminders before automatically deleting your account and all associated data.
          </p>
        </div>

        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-white">Account Deletion Request</h3>
            <span className="px-4 py-1.5 bg-red-500/20 text-red-400 rounded-full text-sm border border-red-500/30">
              Deleted within 30 days
            </span>
          </div>
          <p className="text-white/70">
            Request deletion from your settings, and we&apos;ll permanently erase all your data within 30 days (required for backup purging).
          </p>
        </div>

        <div className="bg-linear-to-r from-[#FFCA40]/10 to-[#FFB700]/10 rounded-xl p-6 border border-[#FFCA40]/20">
          <p className="text-white/90 text-sm">
            <strong className="text-white">Note:</strong> Anonymized, aggregated analytics (with differential privacy applied) may be retained for research purposes, but cannot be traced back to you individually.
          </p>
        </div>
      </div>
    </motion.section>
  );
}

export function ComplianceOversightSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.5 }}
      className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 md:p-12 mb-12"
    >
      <h2 className="text-3xl font-bold text-white mb-8 text-center">Compliance &amp; Oversight</h2>

      <div className="grid md:grid-cols-2 gap-6">
        {COMPLIANCE_ITEMS.map((item, idx) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 + idx * 0.1 }}
            className="bg-white/5 rounded-xl p-6 border border-white/10"
          >
            <div className="w-12 h-12 mb-4 bg-[#FFCA40]/20 rounded-lg flex items-center justify-center text-[#FFCA40] text-xl">
              {item.icon}
            </div>
            <h3 className="text-xl font-bold text-white mb-3">{item.title}</h3>
            <p className="text-white/70">{item.description}</p>
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}

export function PrivacyCtaSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.7 }}
      className="bg-linear-to-r from-[#FFCA40]/20 to-[#FFB700]/20 backdrop-blur-xl rounded-2xl p-8 border border-[#FFCA40]/30 text-center"
    >
      <h2 className="text-3xl font-bold text-white mb-4">
        Questions About Privacy?
      </h2>
      <p className="text-white/80 mb-6 max-w-2xl mx-auto">
        The sections above describe how data is handled today. If anything is unclear, ask Aika in the app or bring it up with the team behind your deployment.
      </p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link
          href="/about"
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-linear-to-r from-[#FFCA40] to-[#FFB700] px-8 py-3 font-bold text-[#001D58] shadow-lg transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] focus-visible:ring-offset-2 focus-visible:ring-offset-[#001D58]"
        >
          Back to About
        </Link>
      </div>
    </motion.section>
  );
}
