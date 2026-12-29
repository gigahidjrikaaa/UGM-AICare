"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { FaStar, FaTrophy } from "react-icons/fa";
import {
  FiBookOpen,
  FiCalendar,
  FiFolder,
  FiHeart,
  FiMessageCircle,
  FiMessageSquare,
  FiSearch,
  FiShield,
  FiTrendingUp,
  FiUsers,
} from "react-icons/fi";

import { SanctuaryBadge, SanctuaryCard } from "@/components/ui/SanctuaryPrimitives";
import {
  SANCTUARY_CONTROLS,
  SANCTUARY_EASING,
  SANCTUARY_LAYOUT,
} from "@/lib/designSystem";

const AGENTS = [
  {
    icon: <FiShield className="h-5 w-5" aria-hidden="true" />,
    tone: "terracotta" as const,
    toneClass: "border-[#E88D72]/28 bg-[#E88D72]/12 text-[#E88D72]",
    title: "Safety Triage Agent (STA)",
    description: "Real-time risk detection and assessment",
    features: [
      "Crisis indicator detection",
      "PII redaction for privacy",
      "Multi-level risk classification",
      "Automatic escalation protocols",
    ],
  },
  {
    icon: <FiMessageSquare className="h-5 w-5" aria-hidden="true" />,
    tone: "sage" as const,
    toneClass: "border-[#6EC4A7]/28 bg-[#6EC4A7]/12 text-[#6EC4A7]",
    title: "Therapeutic Coach Agent (TCA)",
    description: "CBT-informed therapeutic coaching",
    features: [
      "Evidence-based interventions",
      "Personalized coping strategies",
      "Affective regulation techniques",
      "Interactive CBT modules",
    ],
  },
  {
    icon: <FiFolder className="h-5 w-5" aria-hidden="true" />,
    tone: "mist" as const,
    toneClass: "border-[#8BB8E8]/28 bg-[#8BB8E8]/12 text-[#8BB8E8]",
    title: "Case Management Agent (CMA)",
    description: "Professional case management",
    features: [
      "Licensed counselor coordination",
      "SLA tracking and compliance",
      "Crisis intervention routing",
      "Follow-up scheduling",
    ],
  },
  {
    icon: <FiSearch className="h-5 w-5" aria-hidden="true" />,
    tone: "mist" as const,
    toneClass: "border-[#8BB8E8]/28 bg-[#8BB8E8]/12 text-[#8BB8E8]",
    title: "Insights Agent (IA)",
    description: "Privacy-preserving analytics",
    features: [
      "Differential privacy budgets",
      "K-anonymity aggregation",
      "Pattern recognition",
      "Quality improvement metrics",
    ],
  },
];

const PIPELINE = ["User Message", "STA (Triage)", "TCA / CMA", "Response"];

const RESOURCES = [
  {
    title: "UGM Counselor Directory",
    description:
      "Browse verified mental health professionals at UGM, view specializations, availability, and ratings.",
    icon: <FiUsers className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]",
  },
  {
    title: "Emergency Support Hotlines",
    description:
      "24/7 access to crisis hotlines and emergency contacts, including national services and campus support.",
    icon: <FiShield className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#E88D72]/28 bg-[#E88D72]/12 text-[#E88D72]",
  },
  {
    title: "Self-Help Modules",
    description:
      "Evidence-based CBT modules for anxiety, depression, and stress management at your own pace.",
    icon: <FiBookOpen className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#6EC4A7]/25 bg-[#6EC4A7]/12 text-[#6EC4A7]",
  },
  {
    title: "Appointment Booking",
    description:
      "Schedule in-person or virtual appointments with UGM counselors directly with automated reminders.",
    icon: <FiCalendar className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]",
  },
];

const CHECKIN_ITEMS = [
  "Capture valence and arousal using the affective grid",
  "Track PAD signal movement across sessions",
  "Add contextual notes about your day",
  "Identify triggers and patterns over time",
];

const ANALYTICS_ITEMS = [
  "Interactive PAD trend charts and distributions",
  "Weekly and monthly trend analysis",
  "Correlation insights (sleep, stress, etc.)",
  "Exportable reports for counselors",
];

const QUEST_ITEMS = [
  "Mindfulness meditation (5 minutes)",
  "Gratitude journaling",
  "Physical activity check-in",
  "Social connection tasks",
  "Sleep hygiene practices",
];

export default function AboutFeaturesPage() {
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
            What&apos;s inside <span className="text-[#FFCA40]">UGM-AICare</span>
          </h1>
          <p className="text-base leading-relaxed text-[#EFE6D5]/85 sm:text-lg">
            From AI-powered conversations to professional resources, everything built for student mental wellbeing.
          </p>
        </motion.header>

        <SanctuaryCard as="section" padding="lg">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FFCA40]/25 bg-[#FFCA40]/12 text-[#FFCA40]">
              <FiMessageCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                AI Chat Support
              </h2>
              <p className="mt-1 text-sm text-slate-300">Powered by our Safety Agent Suite</p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {AGENTS.map((agent) => (
              <div key={agent.title} className="rounded-xl bg-[#021029]/70 p-5">
                <div className="mb-4 flex items-start gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${agent.toneClass}`}
                  >
                    {agent.icon}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-white">{agent.title}</h3>
                    <p className="text-xs text-slate-400">{agent.description}</p>
                  </div>
                </div>
                <ul className="space-y-1.5 text-sm text-slate-300">
                  {agent.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          agent.tone === "terracotta"
                            ? "bg-[#E88D72]"
                            : agent.tone === "sage"
                              ? "bg-[#6EC4A7]"
                              : "bg-[#8BB8E8]"
                        }`}
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-xl bg-[#021029]/70 p-5">
            <h3 className="text-sm font-semibold text-white">How Agents Work Together</h3>
            <div className="mt-4 flex flex-col items-center justify-center gap-3 md:flex-row">
              {PIPELINE.map((node, idx) => (
                <div key={node} className="flex flex-col items-center gap-3 md:flex-row">
                  <div className="rounded-lg border border-white/10 bg-[#04112E] px-4 py-2 text-sm font-medium text-white">
                    {node}
                  </div>
                  {idx < PIPELINE.length - 1 ? (
                    <ArrowRight
                      className="h-4 w-4 shrink-0 rotate-90 text-[#8BB8E8] md:rotate-0"
                      aria-hidden="true"
                    />
                  ) : null}
                </div>
              ))}
            </div>
            <p className="mt-4 text-center text-xs leading-relaxed text-slate-400">
              Every conversation is orchestrated by LangGraph to support safety, quality, and appropriate escalation.
            </p>
          </div>
        </SanctuaryCard>

        <SanctuaryCard as="section" padding="lg">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]">
              <FiTrendingUp className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Affective Tracking &amp; Journaling
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Understand your PAD patterns over time
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="text-lg font-semibold text-white">Daily Affective Check-ins</h3>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
                {CHECKIN_ITEMS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <FiHeart className="mt-0.5 h-4 w-4 shrink-0 text-[#6EC4A7]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-white">Visual Analytics</h3>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
                {ANALYTICS_ITEMS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <FiTrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#8BB8E8]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-8 rounded-xl bg-[#021029]/70 p-5">
            <h3 className="text-base font-semibold text-white">Private Journaling</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#EFE6D5]/85">
              Express yourself freely in a secure, encrypted journal. Use prompts, free-write, or reflect on your conversations with Aika.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {["Daily Reflection", "Gratitude Journal", "Thought Records", "CBT Worksheets"].map(
                (tag) => (
                  <SanctuaryBadge key={tag} tone="mist">
                    {tag}
                  </SanctuaryBadge>
                ),
              )}
            </div>
          </div>
        </SanctuaryCard>

        <SanctuaryCard as="section" padding="lg">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]">
              <FiUsers className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Professional Resources
              </h2>
              <p className="mt-1 text-sm text-slate-300">Connect with licensed counselors</p>
            </div>
          </div>

          <div className="mt-6 divide-y divide-white/10 border-t border-white/10">
            {RESOURCES.map((resource) => (
              <div key={resource.title} className="flex items-start gap-4 py-5">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${resource.toneClass}`}
                >
                  {resource.icon}
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-white">{resource.title}</h3>
                  <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
                    {resource.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </SanctuaryCard>

        <SanctuaryCard as="section" padding="lg">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FFCA40]/25 bg-[#FFCA40]/12 text-[#FFCA40]">
              <FaTrophy className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                CareQuest Hub &amp; $CARE Tokens
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Gentle wellness activities and progress badges
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-[#021029]/70 p-5">
              <h3 className="text-base font-semibold text-white">Daily Quests</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-300">
                {QUEST_ITEMS.map((quest) => (
                  <li key={quest} className="flex items-center gap-2">
                    <FaStar className="h-3.5 w-3.5 shrink-0 text-[#6EC4A7]" aria-hidden="true" />
                    <span>{quest}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-[#021029]/70 p-5">
              <h3 className="text-base font-semibold text-white">Harmony &amp; Rewards</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Track balance across five dimensions of wellness and earn $CARE tokens and achievement badges for steady habits.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {["Mental", "Physical", "Social", "Academic", "Spiritual"].map((dim) => (
                  <SanctuaryBadge key={dim} tone="neutral">
                    {dim}
                  </SanctuaryBadge>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {["Daily check-in", "Journal entry", "Streaks", "Badges"].map((item) => (
                  <SanctuaryBadge key={item} tone="gold">
                    {item}
                  </SanctuaryBadge>
                ))}
              </div>
            </div>
          </div>
        </SanctuaryCard>

        <SanctuaryCard as="section" accentTop padding="lg">
          <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Try it in the app
            </h2>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link href="/signup" className={SANCTUARY_CONTROLS.btnPrimary}>
                Create an account
              </Link>
              <Link href="/about" className={SANCTUARY_CONTROLS.btnSecondary}>
                Back to About
              </Link>
            </div>
          </div>
        </SanctuaryCard>
      </div>
    </div>
  );
}
