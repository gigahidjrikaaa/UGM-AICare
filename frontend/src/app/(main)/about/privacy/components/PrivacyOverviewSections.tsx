"use client";

import React from "react";
import {
  FiCheck,
  FiEye,
  FiEyeOff,
  FiLock,
  FiShield,
  FiUserCheck,
} from "react-icons/fi";
import { FaUserShield } from "react-icons/fa";

import { SanctuaryBadge, SanctuaryCard } from "@/components/ui/SanctuaryPrimitives";

import {
  ENCRYPTION_GUARANTEES,
  EXPLICIT_OPT_INS,
  WHAT_YOU_CAN_DO,
  WHAT_YOU_CAN_SEE,
  WITHDRAWAL_ITEMS,
} from "../data";

const PRIVACY_PRINCIPLES = [
  {
    icon: <FiEyeOff className="h-5 w-5" aria-hidden="true" />,
    title: "Privacy by Design",
    description:
      "Privacy is built into every feature from the ground up, not added as an afterthought.",
  },
  {
    icon: <FiUserCheck className="h-5 w-5" aria-hidden="true" />,
    title: "You Own Your Data",
    description:
      "Your conversations, affective check-ins, and journals belong to you. Export or delete them anytime.",
  },
  {
    icon: <FiLock className="h-5 w-5" aria-hidden="true" />,
    title: "No Data Selling",
    description:
      "We never sell, rent, or share your personal data with third parties.",
  },
];

export function PrivacyCommitmentSection() {
  return (
    <SanctuaryCard as="section" id="commitment" padding="lg" className="scroll-mt-20">
      <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
        Our Privacy Commitment
      </h2>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {PRIVACY_PRINCIPLES.map((principle) => (
          <div key={principle.title} className="rounded-xl bg-[#021029]/70 p-5">
            <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#6EC4A7]/25 bg-[#6EC4A7]/12 text-[#6EC4A7]">
              {principle.icon}
            </div>
            <h3 className="text-base font-semibold text-white">{principle.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {principle.description}
            </p>
          </div>
        ))}
      </div>
    </SanctuaryCard>
  );
}

export function TechnicalSafeguardsSection() {
  return (
    <SanctuaryCard as="section" id="safeguards" padding="lg" className="scroll-mt-20">
      <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
        Technical Safeguards
      </h2>

      <div className="mt-6 divide-y divide-white/10 border-t border-white/10">
        <div className="space-y-4 py-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]">
              <FaUserShield className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-white">
                Differential Privacy (ε-δ)
              </h3>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
                Our analytics system adds calibrated mathematical noise to prevent individual identification, even alongside external datasets.
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-[#021029]/70 p-4">
            <p className="font-mono text-sm tabular-nums text-[#8BB8E8]">
              ε (epsilon) = 0.1 | δ (delta) = 1e-5
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Aggregated statistics add noise to keep individual re-identification risk minimal.
            </p>
          </div>
        </div>

        <div className="space-y-4 py-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]">
              <FiEye className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-white">K-Anonymity (k ≥ 5)</h3>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
                Aggregated reports require at least 5 similar records before displaying data. Smaller cohorts are suppressed automatically.
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-[#021029]/70 p-4">
            <p className="text-sm leading-relaxed text-slate-300">
              <strong className="font-semibold text-white">Example:</strong> If only 3 students from Computer Science reported anxiety this week, that cohort count is suppressed to protect privacy.
            </p>
          </div>
        </div>

        <div className="space-y-4 py-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#6EC4A7]/25 bg-[#6EC4A7]/12 text-[#6EC4A7]">
              <FiShield className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-white">
                Automatic PII Redaction
              </h3>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
                The Safety Triage Agent detects and redacts personally identifiable information (names, addresses, phone numbers) from logs and analytics.
              </p>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#E88D72]/25 bg-[#021029]/70 p-4">
              <p className="mb-1.5 text-xs font-semibold text-[#E88D72]">
                Before redaction
              </p>
              <p className="font-mono text-sm leading-relaxed text-slate-300">
                &quot;My name is Budi and I live at Jl. Kaliurang 123...&quot;
              </p>
            </div>
            <div className="rounded-xl border border-[#6EC4A7]/25 bg-[#021029]/70 p-4">
              <p className="mb-1.5 text-xs font-semibold text-[#6EC4A7]">
                After redaction
              </p>
              <p className="font-mono text-sm leading-relaxed text-slate-300">
                &quot;My name is [NAME] and I live at [ADDRESS]...&quot;
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4 pt-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#6EC4A7]/25 bg-[#6EC4A7]/12 text-[#6EC4A7]">
              <FiLock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-white">
                Encryption at Rest and in Transit
              </h3>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
                All conversations, affective check-ins, and journal data are encrypted at rest (AES-256) and in transit (TLS 1.3).
              </p>
            </div>
          </div>
          <ul className="grid gap-2.5 text-sm text-slate-300 sm:grid-cols-2">
            {ENCRYPTION_GUARANTEES.map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <FiCheck className="h-4 w-4 shrink-0 text-[#6EC4A7]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SanctuaryCard>
  );
}

export function ConsentControlSection() {
  return (
    <SanctuaryCard as="section" id="consent" padding="lg" className="scroll-mt-20">
      <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
        Consent &amp; Control
      </h2>

      <div className="mt-6 space-y-4">
        <div className="rounded-xl bg-[#021029]/70 p-5">
          <h3 className="text-base font-semibold text-white">Explicit Opt-In</h3>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-300">
            We never assume consent. Every optional data use case requires your explicit permission with plain-language explanations.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {EXPLICIT_OPT_INS.map((item) => (
              <SanctuaryBadge key={item} tone="mist">
                {item}
              </SanctuaryBadge>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-[#021029]/70 p-5">
          <h3 className="text-base font-semibold text-white">Withdrawal Workflows</h3>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-300">
            Changed your mind? You can withdraw consent at any time, and we stop using your data within 24 hours.
          </p>
          <ul className="mt-4 grid gap-2 text-sm text-slate-300 sm:grid-cols-2">
            {WITHDRAWAL_ITEMS.map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#8BB8E8]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl bg-[#021029]/70 p-5">
          <h3 className="text-base font-semibold text-white">Transparency &amp; Audit</h3>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-300">
            Review your data history, consent logs, and access records anytime from your account settings.
          </p>
          <div className="mt-4 grid gap-6 border-t border-white/10 pt-4 md:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-semibold text-white">What you can see</p>
              <ul className="space-y-1.5 text-sm text-slate-300">
                {WHAT_YOU_CAN_SEE.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#6EC4A7]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-white">What you can do</p>
              <ul className="space-y-1.5 text-sm text-slate-300">
                {WHAT_YOU_CAN_DO.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#8BB8E8]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </SanctuaryCard>
  );
}
