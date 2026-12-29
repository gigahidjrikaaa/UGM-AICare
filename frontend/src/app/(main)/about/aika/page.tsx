"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { FiClock, FiHeart, FiMessageCircle, FiSmile } from "react-icons/fi";

import { SanctuaryBadge, SanctuaryCard } from "@/components/ui/SanctuaryPrimitives";
import {
  SANCTUARY_CONTROLS,
  SANCTUARY_EASING,
  SANCTUARY_LAYOUT,
} from "@/lib/designSystem";

const TRAITS = [
  {
    icon: <FiHeart className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#6EC4A7]/25 bg-[#6EC4A7]/12 text-[#6EC4A7]",
    title: "Empathetic",
    description:
      "Aika listens without judgment and provides warm, grounded responses tailored to how you feel.",
  },
  {
    icon: <FiSmile className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#8BB8E8]/25 bg-[#8BB8E8]/12 text-[#8BB8E8]",
    title: "Culturally Aware",
    description:
      "Understands Indonesian campus life, thesis stress, and the pressures students face at UGM.",
  },
  {
    icon: <FiMessageCircle className="h-5 w-5" aria-hidden="true" />,
    toneClass: "border-[#FFCA40]/25 bg-[#FFCA40]/12 text-[#FFCA40]",
    title: "Conversational",
    description:
      "Speaks naturally in Bahasa Indonesia and English so checking in feels straightforward.",
  },
];

const HELP_CATEGORIES = [
  {
    title: "Academic Stress",
    tone: "mist" as const,
    items: ["Exam anxiety", "Assignment overwhelm", "Study burnout", "Performance pressure"],
  },
  {
    title: "Emotional Wellbeing",
    tone: "sage" as const,
    items: ["Feeling lonely or isolated", "Managing sadness", "Dealing with anxiety", "Building self-esteem"],
  },
  {
    title: "Life Challenges",
    tone: "mist" as const,
    items: ["Relationship issues", "Family conflicts", "Future uncertainty", "Identity exploration"],
  },
  {
    title: "Daily Support",
    tone: "sage" as const,
    items: ["Affective check-ins", "Coping strategies", "Stress management", "Building resilience"],
  },
];

const HOW_IT_WORKS = [
  {
    step: "1",
    badgeTone: "terracotta" as const,
    title: "Safety-First Triage",
    description:
      "Every message is assessed by our Safety Triage Agent (STA) to detect crisis indicators and determine the appropriate level of support.",
  },
  {
    step: "2",
    badgeTone: "sage" as const,
    title: "CBT-Informed Coaching",
    description:
      "For everyday challenges, Aika offers structured cognitive behavioral therapy (CBT) techniques and grounding strategies.",
  },
  {
    step: "3",
    badgeTone: "terracotta" as const,
    title: "Professional Escalation",
    description:
      "If high-risk signals appear, the workflow routes you toward licensed counselors and immediate 24/7 crisis lines.",
  },
  {
    step: "4",
    badgeTone: "mist" as const,
    title: "Personalized Continuity",
    description:
      "Over time, check-ins help surface recurring patterns privately so support steps stay relevant to your semester.",
  },
];

export default function AboutAikaPage() {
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
            Meet <span className="text-[#FFCA40]">Aika</span>
          </h1>
          <p className="text-base leading-relaxed text-[#EFE6D5]/85 sm:text-lg">
            An AI companion for UGM students, available anytime.
          </p>
        </motion.header>

        <SanctuaryCard as="section" padding="lg">
          <div className="grid items-center gap-8 md:grid-cols-12">
            <div className="space-y-4 md:col-span-8">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Who is Aika?
              </h2>
              <p className="max-w-2xl text-base leading-relaxed text-[#EFE6D5]/90">
                Aika is an AI companion for Indonesian university students. The name comes from the Japanese word for{" "}
                <span className="font-semibold text-[#FFCA40]">&quot;love song.&quot;</span>
              </p>
              <p className="max-w-2xl text-base leading-relaxed text-slate-300">
                Students use Aika to talk through stressful periods and to find campus resources when they need more than a conversation. Conversations remain private by default.
              </p>
              <p className="max-w-2xl text-base leading-relaxed text-slate-300">
                Academic pressure, relationship trouble, or a difficult week: Aika is available anytime without judgment.
              </p>
            </div>
            <div className="flex justify-center md:col-span-4">
              <div className="relative h-64 w-64 rounded-2xl bg-[#021029]/70 p-4 sm:h-72 sm:w-72">
                <div className="relative h-full w-full overflow-hidden rounded-full border border-white/10">
                  <Image
                    src="/aika-human.webp"
                    alt="Aika companion portrait"
                    fill
                    className="object-cover"
                    priority
                  />
                </div>
                <span
                  className="absolute bottom-5 right-5 inline-flex items-center gap-1.5 rounded-lg border border-[#6EC4A7]/30 bg-[#04112E] px-2.5 py-1 text-xs font-medium text-[#6EC4A7]"
                >
                  <span className="h-2 w-2 rounded-full bg-[#6EC4A7]" aria-hidden="true" />
                  Online 24/7
                </span>
              </div>
            </div>
          </div>
        </SanctuaryCard>

        <SanctuaryCard as="section" padding="lg">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Aika&apos;s Personality
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {TRAITS.map((trait) => (
              <div key={trait.title} className="rounded-xl bg-[#021029]/70 p-5">
                <div
                  className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border ${trait.toneClass}`}
                >
                  {trait.icon}
                </div>
                <h3 className="text-base font-semibold text-white">{trait.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {trait.description}
                </p>
              </div>
            ))}
          </div>
        </SanctuaryCard>

        <SanctuaryCard as="section" padding="lg">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            What Aika Can Help With
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {HELP_CATEGORIES.map((category) => (
              <div key={category.title} className="rounded-xl bg-[#021029]/70 p-5">
                <h3 className="text-base font-semibold text-white">{category.title}</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-300">
                  {category.items.map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          category.tone === "sage" ? "bg-[#6EC4A7]" : "bg-[#8BB8E8]"
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </SanctuaryCard>

        <SanctuaryCard as="section" padding="lg">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            How Aika Works
          </h2>
          <ol className="mt-6 divide-y divide-white/10 border-t border-white/10">
            {HOW_IT_WORKS.map((item) => (
              <li key={item.step} className="flex items-start gap-4 py-5">
                <SanctuaryBadge
                  tone={item.badgeTone}
                  className="mt-0.5 h-8 w-8 justify-center px-0 font-mono text-xs font-semibold tabular-nums"
                >
                  {item.step}
                </SanctuaryBadge>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-white">{item.title}</h3>
                  <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
                    {item.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </SanctuaryCard>

        <SanctuaryCard as="section" accentTop padding="lg">
          <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl space-y-2">
              <div className="flex items-center gap-2.5">
                <FiClock className="h-5 w-5 text-[#6EC4A7]" aria-hidden="true" />
                <h2 className="text-2xl font-bold tracking-tight text-white">
                  Always Available
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                Aika is here 24/7, whether it&apos;s 2 AM before an exam or late at night when you need to sort out your thoughts. No appointments needed, no waiting time, just steady support when you need it.
              </p>
            </div>
            <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
              <Link href="/aika" className={SANCTUARY_CONTROLS.btnPrimary}>
                Start chatting now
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
