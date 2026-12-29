"use client";

import React from "react";
import Link from "next/link";
import { FaGraduationCap } from "react-icons/fa";
import {
  FiAward,
  FiBookOpen,
  FiCheckCircle,
  FiTarget,
  FiTrendingUp,
  FiUsers,
} from "react-icons/fi";

import { SanctuaryBadge, SanctuaryCard } from "@/components/ui/SanctuaryPrimitives";
import { SANCTUARY_CONTROLS } from "@/lib/designSystem";

import {
  CLINICAL_OVERSIGHT_ITEMS,
  DSR_STAGES,
  HARM_MITIGATION_LEFT,
  HARM_MITIGATION_RIGHT,
  IRB_ITEMS,
  OPEN_SOURCE_COMPONENTS,
  RESEARCH_QUESTIONS,
} from "../data";

const TEAM_GROUPS = [
  {
    role: "Principal Investigators",
    icon: <FaGraduationCap className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]",
    members: [
      "Faculty from Computer Science",
      "Faculty from Psychology",
      "Faculty from Public Health",
    ],
  },
  {
    role: "Clinical Advisors",
    icon: <FiUsers className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#6EC4A7]/25 bg-[#6EC4A7]/12 text-[#6EC4A7]",
    members: [
      "Licensed Clinical Counselors",
      "UGM Counseling Center Staff",
      "Psychiatry Consultants",
    ],
  },
  {
    role: "Development Team",
    icon: <FiTrendingUp className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#FFCA40]/25 bg-[#FFCA40]/12 text-[#FFCA40]",
    members: ["AI/ML Engineers", "Full-Stack Developers", "UX/UI Designers"],
  },
];

export function DsrFrameworkSection() {
  return (
    <SanctuaryCard as="section" id="dsr" padding="lg" className="scroll-mt-20">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]">
          <FiTarget className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Design Science Research (DSR)
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            6 iterative stages of development and evaluation
          </p>
        </div>
      </div>

      <ol className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {DSR_STAGES.map((stage) => (
          <li key={stage.stage} className="rounded-xl bg-[#021029]/70 p-5">
            <div className="mb-3 flex items-center gap-3">
              <SanctuaryBadge
                tone={stage.tone}
                className="h-8 w-8 justify-center px-0 font-mono text-xs font-semibold tabular-nums"
              >
                {stage.stage}
              </SanctuaryBadge>
              <h3 className="text-base font-semibold text-white">{stage.title}</h3>
            </div>
            <p className="text-sm leading-relaxed text-slate-300">
              {stage.description}
            </p>
          </li>
        ))}
      </ol>
    </SanctuaryCard>
  );
}

export function ResearchQuestionsSection() {
  return (
    <SanctuaryCard as="section" id="questions" padding="lg" className="scroll-mt-20">
      <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
        Core Research Questions
      </h2>

      <div className="mt-6 divide-y divide-white/10 border-t border-white/10">
        {RESEARCH_QUESTIONS.map((rq) => (
          <div key={rq.id} className="flex flex-col gap-4 py-6 sm:flex-row sm:items-start">
            <SanctuaryBadge
              tone="mist"
              className="w-fit shrink-0 font-mono font-semibold tabular-nums"
            >
              {rq.id}
            </SanctuaryBadge>
            <div className="min-w-0 flex-1 space-y-3">
              <h3 className="text-lg font-semibold leading-snug text-white">
                {rq.question}
              </h3>
              <p className="max-w-2xl text-sm leading-relaxed text-[#EFE6D5]/85">
                <strong className="font-semibold text-white">Hypothesis:</strong>{" "}
                {rq.hypothesis}
              </p>
              <div className="rounded-xl bg-[#021029]/70 p-4">
                <p className="mb-2 text-xs font-semibold text-slate-400">Methods</p>
                <ul className="space-y-1.5 text-sm text-slate-300">
                  {rq.methods.map((method) => (
                    <li key={method} className="flex items-center gap-2">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#8BB8E8]"
                        aria-hidden="true"
                      />
                      <span>{method}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </div>
    </SanctuaryCard>
  );
}

export function ClinicalGovernanceSection() {
  return (
    <SanctuaryCard as="section" id="governance" padding="lg" className="scroll-mt-20">
      <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
        Clinical Governance &amp; Ethics
      </h2>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-[#021029]/70 p-5">
          <div className="mb-3 flex items-center gap-2.5">
            <FiAward className="h-5 w-5 text-[#6EC4A7]" aria-hidden="true" />
            <h3 className="text-lg font-semibold text-white">IRB Approval</h3>
          </div>
          <p className="mb-4 text-sm leading-relaxed text-slate-300">
            All research protocols have been reviewed and approved by Universitas Gadjah Mada&apos;s Institutional Review Board (IRB).
          </p>
          <ul className="space-y-2 text-sm text-slate-300">
            {IRB_ITEMS.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <FiCheckCircle className="h-4 w-4 shrink-0 text-[#6EC4A7]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl bg-[#021029]/70 p-5">
          <div className="mb-3 flex items-center gap-2.5">
            <FiUsers className="h-5 w-5 text-[#8BB8E8]" aria-hidden="true" />
            <h3 className="text-lg font-semibold text-white">Clinical Oversight</h3>
          </div>
          <p className="mb-4 text-sm leading-relaxed text-slate-300">
            Licensed mental health professionals provide ongoing supervision and quality assurance for AI-generated interventions.
          </p>
          <ul className="space-y-2 text-sm text-slate-300">
            {CLINICAL_OVERSIGHT_ITEMS.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <FiCheckCircle className="h-4 w-4 shrink-0 text-[#8BB8E8]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-[#E88D72]/25 bg-[#021029]/70 p-5">
        <h3 className="text-base font-semibold text-[#F7C6B6]">Harm Mitigation</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
          Student safety thresholds trigger conservative escalation protocols:
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <ul className="space-y-2 text-sm text-slate-300">
            {HARM_MITIGATION_LEFT.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E88D72]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <ul className="space-y-2 text-sm text-slate-300">
            {HARM_MITIGATION_RIGHT.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E88D72]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SanctuaryCard>
  );
}

export function ResearchTeamSection() {
  return (
    <SanctuaryCard as="section" id="team" padding="lg" className="scroll-mt-20">
      <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
        Research Team
      </h2>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {TEAM_GROUPS.map((group) => (
          <div key={group.role} className="rounded-xl bg-[#021029]/70 p-5">
            <div
              className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border ${group.toneClass}`}
            >
              {group.icon}
            </div>
            <h3 className="text-base font-semibold text-white">{group.role}</h3>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-300">
              {group.members.map((member) => (
                <li key={member}>{member}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </SanctuaryCard>
  );
}

export function PublicationsSection() {
  return (
    <SanctuaryCard as="section" id="publications" padding="lg" className="scroll-mt-20">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]">
          <FiBookOpen className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Publications &amp; Presentations
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Sharing our findings with the research community
          </p>
        </div>
      </div>

      <div className="mt-6 divide-y divide-white/10 border-t border-white/10">
        <div className="space-y-3 py-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-white">Journal Articles</h3>
            <SanctuaryBadge tone="gold">Upcoming</SanctuaryBadge>
          </div>
          <ul className="space-y-2 text-sm leading-relaxed text-slate-300">
            <li>
              &quot;AI-Powered Safety Agent Frameworks for University Mental Health: A Design Science Approach&quot; (in preparation)
            </li>
            <li>
              &quot;Differential Privacy in Mental Health Analytics: Balancing Insights and Individual Privacy&quot; (under review)
            </li>
          </ul>
        </div>

        <div className="space-y-3 py-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-white">
              Conference Presentations
            </h3>
            <SanctuaryBadge tone="sage">Accepted</SanctuaryBadge>
          </div>
          <ul className="space-y-2 text-sm leading-relaxed text-slate-300">
            <li>ACM CHI 2025 Workshop on AI for Mental Health</li>
            <li>
              International Conference on Design Science Research (DESRIST) 2025
            </li>
          </ul>
        </div>

        <div className="space-y-3 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-white">Open Source</h3>
            <SanctuaryBadge tone="mist">Available</SanctuaryBadge>
          </div>
          <p className="text-sm leading-relaxed text-slate-300">
            Key components of UGM-AICare are open-sourced to benefit the research community:
          </p>
          <div className="flex flex-wrap gap-2">
            {OPEN_SOURCE_COMPONENTS.map((component) => (
              <SanctuaryBadge key={component} tone="mist">
                {component}
              </SanctuaryBadge>
            ))}
          </div>
        </div>
      </div>
    </SanctuaryCard>
  );
}

export function CollaborationSection() {
  return (
    <SanctuaryCard as="section" accentTop padding="lg">
      <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Interested in Collaborating?
          </h2>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            We welcome partnerships with researchers, universities, and mental health organizations. The source code is public on GitHub.
          </p>
        </div>
        <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
          <Link
            href="https://github.com/gigahidjrikaaa/UGM-AICare"
            target="_blank"
            rel="noopener noreferrer"
            className={SANCTUARY_CONTROLS.btnPrimary}
          >
            View on GitHub
          </Link>
          <Link href="/about" className={SANCTUARY_CONTROLS.btnSecondary}>
            Back to About
          </Link>
        </div>
      </div>
    </SanctuaryCard>
  );
}
