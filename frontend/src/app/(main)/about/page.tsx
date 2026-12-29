"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { FaGraduationCap } from "react-icons/fa";
import {
  FiArrowRight,
  FiBookOpen,
  FiHeart,
  FiShield,
  FiUsers,
  FiZap,
} from "react-icons/fi";

import { SanctuaryBadge, SanctuaryCard } from "@/components/ui/SanctuaryPrimitives";
import { useI18n } from "@/i18n/I18nProvider";
import {
  FOCUS_RING,
  SANCTUARY_CONTROLS,
  SANCTUARY_EASING,
  SANCTUARY_LAYOUT,
  SANCTUARY_MOTION,
} from "@/lib/designSystem";

const AGENTS = [
  {
    name: "Safety Triage Agent (STA)",
    tone: "terracotta" as const,
    role: "Risk routing",
    description:
      "Classifies messages, estimates risk level, and decides whether a case should be routed to coaching or human escalation.",
  },
  {
    name: "Therapeutic Coach Agent (TCA)",
    tone: "sage" as const,
    role: "Guided support",
    description:
      "Provides structured, CBT-informed support, grounded exercises, and small next-step plans.",
  },
  {
    name: "Case Management Agent (CMA)",
    tone: "mist" as const,
    role: "Counselor handoff",
    description:
      "Turns escalations into actionable cases with assignment, follow-up prompts, and documented outcomes.",
  },
  {
    name: "Insights Agent (IA)",
    tone: "mist" as const,
    role: "Aggregated trends",
    description:
      "Aggregates patterns for campus-level insights while reducing individual privacy risk.",
  },
];

const WORKFLOW_STEPS = [
  { label: "Signal", detail: "Student message or check-in" },
  { label: "Triage", detail: "Risk estimation and routing" },
  { label: "Support", detail: "Coaching and exercises" },
  { label: "Escalate", detail: "Case creation when needed" },
  { label: "Audit", detail: "Notes and follow-up" },
];

const MISSION_PILLARS = [
  {
    icon: <FiZap className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#FFCA40]/25 bg-[#FFCA40]/12 text-[#FFCA40]",
    title: "Earlier Signals",
    description: "Surface risk indicators sooner to reduce time-to-support.",
  },
  {
    icon: <FiUsers className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]",
    title: "Workflow-Aware",
    description: "Route students across coaching, counseling, and follow-up pathways.",
  },
  {
    icon: <FiShield className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#6EC4A7]/25 bg-[#6EC4A7]/12 text-[#6EC4A7]",
    title: "Privacy-First",
    description: "Minimize exposure by design through redaction and least-privilege access.",
  },
];

export default function AboutPage() {
  const { t } = useI18n();

  const exploreCards = [
    {
      href: "/about/aika",
      icon: <FiHeart className="h-5 w-5" aria-hidden="true" />,
      title: t("about.card_aika"),
      desc: "How Aika listens, supports, and knows when to escalate.",
      toneClass: "border-[#FFCA40]/25 bg-[#FFCA40]/12 text-[#FFCA40]",
      span: "lg:col-span-2",
    },
    {
      href: "/about/instruments",
      icon: <FiBookOpen className="h-5 w-5" aria-hidden="true" />,
      title: t("about.card_instruments"),
      desc: "Validated clinical scales mapped to conversation signals.",
      toneClass: "border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]",
      span: "lg:col-span-2",
    },
    {
      href: "/about/features",
      icon: <FiZap className="h-5 w-5" aria-hidden="true" />,
      title: t("about.card_features"),
      desc: "Agent suite, journaling, booking, and CareQuest overview.",
      toneClass: "border-[#6EC4A7]/25 bg-[#6EC4A7]/12 text-[#6EC4A7]",
      span: "lg:col-span-2",
    },
    {
      href: "/about/privacy",
      icon: <FiShield className="h-5 w-5" aria-hidden="true" />,
      title: t("about.card_privacy"),
      desc: "Encryption, redaction, differential privacy, and UU PDP alignment.",
      toneClass: "border-[#6EC4A7]/25 bg-[#6EC4A7]/12 text-[#6EC4A7]",
      span: "lg:col-span-3",
    },
    {
      href: "/about/research",
      icon: <FaGraduationCap className="h-5 w-5" aria-hidden="true" />,
      title: t("about.card_research"),
      desc: "DSR methodology, research questions, governance, and team.",
      toneClass: "border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]",
      span: "sm:col-span-2 lg:col-span-3",
    },
  ];

  return (
    <div className="relative min-h-screen bg-transparent pt-24 pb-20 text-white">
      <div className={`${SANCTUARY_LAYOUT.container} space-y-16 lg:space-y-20`}>
        <section className="grid gap-10 md:grid-cols-12 md:items-center">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: SANCTUARY_EASING }}
            className="space-y-6 md:col-span-7"
          >
            <h1 className="text-balance text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.25rem]">
              {t("about.hero_lead")}{" "}
              <span className="text-[#FFCA40]">{t("about.hero_highlight")}</span>
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-[#EFE6D5]/90 sm:text-lg">
              {t("about.hero_desc")}
            </p>
            <div className="flex flex-col gap-3 pt-1 sm:flex-row">
              <Link href="/aika" className={SANCTUARY_CONTROLS.btnPrimary}>
                <span>{t("about.cta_aika")}</span>
                <FiArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
              <Link href="/about/privacy" className={SANCTUARY_CONTROLS.btnSecondary}>
                {t("about.cta_privacy")}
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.07, ease: SANCTUARY_EASING }}
            className="md:col-span-5"
          >
            <SanctuaryCard padding="sm">
              <div className="relative aspect-4/5 w-full overflow-hidden rounded-xl bg-[#021029]">
                <Image
                  src="/aika-human.webp"
                  alt={t("about.aika_image_alt")}
                  fill
                  className="object-cover"
                  priority
                />
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 px-1">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-white/15 bg-[#021029]">
                    <Image
                      src="/UGM_Lambang.png"
                      alt="UGM"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white">
                      {t("about.badge_title")}
                    </div>
                    <div className="truncate text-xs text-slate-400">
                      {t("about.badge_subtitle")}
                    </div>
                  </div>
                </div>
                <SanctuaryBadge tone="sage" className="shrink-0">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#6EC4A7]"
                    aria-hidden="true"
                  />
                  {t("about.safety_tag")}
                </SanctuaryBadge>
              </div>
            </SanctuaryCard>
          </motion.div>
        </section>

        <SanctuaryCard as="section" id="mission" padding="lg" className="scroll-mt-20">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#FFCA40]/25 bg-[#FFCA40]/12 text-[#FFCA40]">
              <FiHeart className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {t("about.mission_title")}
              </h2>
              <p className="text-sm leading-relaxed text-[#EFE6D5]/90 sm:text-base">
                {t("about.mission_desc")}
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {MISSION_PILLARS.map((item) => (
              <div key={item.title} className="rounded-xl bg-[#021029]/70 p-5">
                <div
                  className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg border ${item.toneClass}`}
                >
                  {item.icon}
                </div>
                <h3 className="text-base font-semibold text-white">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </SanctuaryCard>

        <SanctuaryCard as="section" id="agents" padding="lg" className="scroll-mt-20">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E88D72]/28 bg-[#E88D72]/12 text-[#E88D72]">
              <FiShield className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {t("about.agents_title")}
              </h2>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                {t("about.agents_desc")}
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {AGENTS.map((agent) => (
              <div key={agent.name} className="rounded-xl bg-[#021029]/70 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-white">{agent.name}</h3>
                  <SanctuaryBadge tone={agent.tone}>{agent.role}</SanctuaryBadge>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  {agent.description}
                </p>
              </div>
            ))}
          </div>

          <ol className="mt-8 grid grid-cols-1 divide-y divide-white/10 border-t border-white/10 pt-2 md:grid-cols-5 md:divide-x md:divide-y-0">
            {WORKFLOW_STEPS.map((step, idx) => (
              <li key={step.label} className="py-4 md:px-4 md:py-5 md:first:pl-0 md:last:pr-0">
                <span className="font-mono text-xs font-medium tabular-nums text-[#FFCA40]">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="mt-1.5 text-sm font-semibold text-white">{step.label}</div>
                <div className="mt-1 text-xs leading-relaxed text-slate-400">
                  {step.detail}
                </div>
              </li>
            ))}
          </ol>
        </SanctuaryCard>

        <SanctuaryCard as="section" id="research-context" padding="lg" className="scroll-mt-20">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]">
              <FaGraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {t("about.research_title")}
            </h2>
          </div>

          <dl className="mt-6 grid gap-8 border-t border-white/10 pt-6 md:grid-cols-2">
            <div>
              <dt className="text-base font-semibold text-white">
                Why an agentic workflow?
              </dt>
              <dd className="mt-2 text-sm leading-relaxed text-slate-300">
                A single assistant often mixes responsibilities (triage, coaching, escalation) in ways that are hard to audit. In contrast, a workflow separates roles and makes routing decisions explicit.
              </dd>
            </div>
            <div>
              <dt className="text-base font-semibold text-white">
                What &ldquo;safety-first&rdquo; means here
              </dt>
              <dd className="mt-2 text-sm leading-relaxed text-slate-300">
                The design prioritizes conservative handling for higher-risk signals: clearer handoff, more structure, and fewer assumptions. It also reduces privacy risk through redaction and minimal exposure.
              </dd>
            </div>
          </dl>
        </SanctuaryCard>

        <section aria-label="Explore UGM-AICare" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {exploreCards.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className={`group flex h-full flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#04112E]/90 p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)] [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 ${SANCTUARY_MOTION.surface} ${SANCTUARY_MOTION.press} ${card.span} ${FOCUS_RING}`}
            >
              <div className="space-y-3">
                <div
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border ${card.toneClass}`}
                >
                  {card.icon}
                </div>
                <h3 className="text-lg font-semibold text-white">{card.title}</h3>
                <p className="text-sm leading-relaxed text-slate-300">{card.desc}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-[#FFCA40]">
                Open page
                <FiArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </section>

        <SanctuaryCard as="section" accentTop padding="lg">
          <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {t("about.cta_title")}
            </h2>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link href="/aika" className={SANCTUARY_CONTROLS.btnPrimary}>
                {t("about.cta_talk")}
              </Link>
              <Link href="/about/research" className={SANCTUARY_CONTROLS.btnSecondary}>
                {t("about.cta_research")}
              </Link>
            </div>
          </div>
        </SanctuaryCard>
      </div>
    </div>
  );
}
