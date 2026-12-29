"use client";

import React from "react";
import Link from "next/link";
import { FiAlertTriangle, FiClipboard, FiGlobe, FiShield } from "react-icons/fi";

import {
  SanctuaryAlert,
  SanctuaryBadge,
  SanctuaryCard,
} from "@/components/ui/SanctuaryPrimitives";
import { SANCTUARY_CONTROLS } from "@/lib/designSystem";

const RETENTION_TIERS = [
  {
    title: "Active Account Data",
    badge: "Retained indefinitely",
    tone: "sage" as const,
    description:
      "Your conversations, affective check-ins, and journals are kept as long as your account is active so you can reference them anytime.",
  },
  {
    title: "Inactive Account Data",
    badge: "Deleted after 24 months",
    tone: "gold" as const,
    description:
      "If you do not log in for 2 years, we send reminders before automatically deleting your account and associated data.",
  },
  {
    title: "Account Deletion Request",
    badge: "Deleted within 30 days",
    tone: "terracotta" as const,
    description:
      "Request deletion from your settings and we permanently erase all your data within 30 days (required for backup purging).",
  },
];

const COMPLIANCE_ITEMS = [
  {
    title: "Indonesia UU PDP Alignment",
    description:
      "Designed in alignment with Indonesia's Personal Data Protection Law (UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi), covering lawful consent, data minimization, and user rights.",
    icon: <FiGlobe className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#6EC4A7]/25 bg-[#6EC4A7]/12 text-[#6EC4A7]",
  },
  {
    title: "Research Ethics Guidelines",
    description:
      "The study follows UGM's research ethics guidelines: participation is voluntary, and consent is collected before any data use.",
    icon: <FiClipboard className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]",
  },
  {
    title: "Security Practices",
    description:
      "Encryption, least-privilege access, and dependency updates are part of the regular development process.",
    icon: <FiShield className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#6EC4A7]/25 bg-[#6EC4A7]/12 text-[#6EC4A7]",
  },
  {
    title: "Incident Response Plan",
    description:
      "If a breach ever affects this platform, the goal is to notify affected users within 72 hours with clear remediation steps.",
    icon: <FiAlertTriangle className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#E88D72]/28 bg-[#E88D72]/12 text-[#E88D72]",
  },
];

export function DataRetentionSection() {
  return (
    <SanctuaryCard as="section" id="retention" padding="lg" className="scroll-mt-20">
      <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
        Data Retention &amp; Deletion
      </h2>

      <div className="mt-6 divide-y divide-white/10 border-t border-white/10">
        {RETENTION_TIERS.map((tier) => (
          <div key={tier.title} className="space-y-2 py-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-white">{tier.title}</h3>
              <SanctuaryBadge tone={tier.tone}>{tier.badge}</SanctuaryBadge>
            </div>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              {tier.description}
            </p>
          </div>
        ))}
      </div>

      <SanctuaryAlert tone="mist" className="mt-4">
        <p className="text-sm leading-relaxed">
          <strong className="font-semibold text-white">Note:</strong> Anonymized, aggregated analytics (with differential privacy applied) may be retained for research purposes and cannot be traced back to you individually.
        </p>
      </SanctuaryAlert>
    </SanctuaryCard>
  );
}

export function ComplianceOversightSection() {
  return (
    <SanctuaryCard as="section" id="compliance" padding="lg" className="scroll-mt-20">
      <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
        Compliance &amp; Oversight
      </h2>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {COMPLIANCE_ITEMS.map((item) => (
          <div key={item.title} className="rounded-xl bg-[#021029]/70 p-5">
            <div
              className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border ${item.toneClass}`}
            >
              {item.icon}
            </div>
            <h3 className="text-base font-semibold text-white">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </SanctuaryCard>
  );
}

export function PrivacyCtaSection() {
  return (
    <SanctuaryCard as="section" accentTop padding="lg">
      <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Questions About Privacy?
          </h2>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            The sections above describe how data is handled today. If anything is unclear, ask Aika in the app or contact the team behind your deployment.
          </p>
        </div>
        <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/about" className={SANCTUARY_CONTROLS.btnPrimary}>
            Back to About
          </Link>
        </div>
      </div>
    </SanctuaryCard>
  );
}
