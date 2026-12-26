"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { FiHeart, FiShield, FiUsers, FiZap, FiBookOpen } from "react-icons/fi";
import { FaGraduationCap } from "react-icons/fa";
import { FOCUS_RING } from "@/components/ui/a11y";
import { useI18n } from "@/i18n/I18nProvider";

export default function AboutPage() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen bg-transparent pt-24 pb-14 px-4 sm:px-6 relative">

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Hero */}
        <section className="mb-14">
          <div className="grid gap-10 md:grid-cols-12 md:items-center">
            <motion.div
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="md:col-span-7"
            >
              <h1 className="text-4xl md:text-6xl font-bold text-white leading-tight mb-6">
                {t("about.hero_lead")}{" "}
                <span className="text-[#FFCA40]">{t("about.hero_highlight")}</span>
              </h1>
              <p className="text-lg md:text-xl text-white/80 leading-relaxed">
                {t("about.hero_desc")}
              </p>

              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link
                  href="/aika"
                  className={`inline-flex items-center justify-center rounded-full px-6 py-3 font-semibold text-[#001D58] bg-[#FFCA40] hover:bg-[#FFCA40]/90 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
                >
                  {t("about.cta_aika")}
                </Link>
                <Link
                  href="/about/privacy"
                  className={`inline-flex items-center justify-center rounded-full px-6 py-3 font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
                >
                  {t("about.cta_privacy")}
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05 }}
              className="md:col-span-5"
            >
              <div className="relative overflow-hidden rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md">
                <div className="absolute inset-0 opacity-20">
                  <Image
                    src="/wave-pattern.svg"
                    alt=""
                    fill
                    className="object-cover"
                    priority={false}
                  />
                </div>
                <div className="relative p-5">
                  <div className="relative aspect-4/5 w-full overflow-hidden rounded-xl border border-white/15">
                    <Image
                      src="/aika-human.webp"
                      alt={t("about.aika_image_alt")}
                      fill
                      className="object-cover"
                      priority
                    />
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-white/20">
                        <Image
                          src="/UGM_Lambang.png"
                          alt="UGM"
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white leading-tight">
                          {t("about.badge_title")}
                        </div>
                        <div className="text-xs text-white/65">{t("about.badge_subtitle")}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-[#FFCA40]" />
                      <span className="text-xs font-medium text-white/70">
                        {t("about.safety_tag")}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Mission */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 md:p-12 mb-12"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-[#FFCA40]/20 rounded-full p-3">
              <FiHeart className="text-[#FFCA40] text-2xl" />
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white">{t("about.mission_title")}</h2>
          </div>

          <p className="text-white/90 text-lg leading-relaxed mb-6">
            {t("about.mission_desc")}
          </p>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: <FiZap />,
                title: "Earlier Signals",
                description: "Surface risk indicators sooner to reduce time-to-support"
              },
              {
                icon: <FiUsers />,
                title: "Workflow-Aware",
                description: "Route students across coaching, counseling, and follow-up pathways"
              },
              {
                icon: <FiShield />,
                title: "Privacy-First",
                description: "Minimize exposure by design through redaction and least-privilege access"
              }
            ].map((item, idx) => (
              <div key={idx} className="bg-white/5 rounded-xl p-6 border border-white/10">
                <div className="text-[#FFCA40] text-3xl mb-3">{item.icon}</div>
                <h3 className="text-white font-bold text-lg mb-2">{item.title}</h3>
                <p className="text-white/70 text-sm">{item.description}</p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* How it works */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 md:p-12 mb-12"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-[#FFCA40]/20 rounded-full p-3">
              <FiShield className="text-[#FFCA40] text-2xl" />
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white">{t("about.agents_title")}</h2>
          </div>

          <p className="text-white/90 text-lg mb-8">
            {t("about.agents_desc")}
          </p>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                name: "Safety Triage Agent (STA)",
                description: "Classifies messages, estimates risk level, and decides whether a case should be routed to coaching or escalation"
              },
              {
                name: "Therapeutic Coach Agent (TCA)",
                description: "Provides structured, CBT-informed support, grounded exercises, and small next-step plans"
              },
              {
                name: "Case Management Agent (CMA)",
                description: "Turns escalations into actionable cases with assignment, follow-up prompts, and documented outcomes"
              },
              {
                name: "Insights Agent (IA)",
                description: "Aggregates patterns for campus-level insights while aiming to reduce privacy risk"
              }
            ].map((agent, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + idx * 0.1 }}
                className="bg-white/5 backdrop-blur-md rounded-xl p-6 border border-white/10 hover:border-[#FFCA40]/50 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
              >
                <h3 className="text-xl font-bold text-white mb-3">{agent.name}</h3>
                <p className="text-white/70 leading-relaxed">{agent.description}</p>
              </motion.div>
            ))}
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-5">
            {[
              { label: "Signal", detail: "Student message / check-in" },
              { label: "Triage", detail: "Risk estimation + routing" },
              { label: "Support", detail: "Coaching + exercises" },
              { label: "Escalate", detail: "Case creation when needed" },
              { label: "Audit", detail: "Notes + follow-up" },
            ].map((step, idx) => (
              <div
                key={step.label}
                className="relative rounded-xl border border-white/15 bg-white/5 p-4"
              >
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-white">{step.label}</div>
                  <div className="text-xs text-white/50">{String(idx + 1).padStart(2, "0")}</div>
                </div>
                <div className="mt-2 text-sm text-white/70 leading-relaxed">{step.detail}</div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Research / Team */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 md:p-12 mb-12"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-[#FFCA40]/20 rounded-full p-3">
              <FaGraduationCap className="text-[#FFCA40] text-2xl" />
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white">{t("about.research_title")}</h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-white/15 bg-white/5 p-6">
              <div className="text-white font-semibold mb-2">Why an agentic workflow?</div>
              <p className="text-white/75 leading-relaxed">
                A single assistant often mixes responsibilities (triage, coaching, escalation) in ways that are hard to audit.
                In contrast, a workflow separates roles and makes routing decisions explicit.
              </p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 p-6">
              <div className="text-white font-semibold mb-2">What “safety-first” means here</div>
              <p className="text-white/75 leading-relaxed">
                The design prioritizes conservative handling for higher-risk signals: clearer handoff, more structure, and fewer assumptions.
                It also aims to reduce privacy risk through redaction and minimal exposure.
              </p>
            </div>
          </div>
        </motion.section>

        {/* Explore More - Navigation Cards */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-6">
            {[
              {
                href: "/about/aika",
                icon: <FiHeart aria-hidden="true" />,
                title: t("about.card_aika"),
                color: "from-[#FFCA40] to-[#E6B22E]",
                span: "lg:col-span-2",
              },
              {
                href: "/about/instruments",
                icon: <FiBookOpen aria-hidden="true" />,
                title: t("about.card_instruments"),
                color: "from-[#6A98F0] to-[#00308F]",
                span: "lg:col-span-2",
              },
              {
                href: "/about/features",
                icon: <FiZap aria-hidden="true" />,
                title: t("about.card_features"),
                color: "from-[#1A56DB] to-[#001D58]",
                span: "lg:col-span-2",
              },
              {
                href: "/about/privacy",
                icon: <FiShield aria-hidden="true" />,
                title: t("about.card_privacy"),
                color: "from-[#FFCA40] to-[#6A98F0]",
                span: "lg:col-span-3",
              },
              {
                href: "/about/research",
                icon: <FaGraduationCap aria-hidden="true" />,
                title: t("about.card_research"),
                color: "from-[#6A98F0] to-[#FFCA40]",
                span: "sm:col-span-2 lg:col-span-3",
              },
            ].map((card) => (
              <Link
                key={card.href}
                href={card.href}
                className={`block rounded-xl ${card.span} ${FOCUS_RING}`}
              >
                <motion.div
                  whileHover={{ y: -6 }}
                  transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                  className="bg-white/10 rounded-xl p-6 border border-white/20 hover:border-[#FFCA40]/50 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] h-full cursor-pointer"
                >
                  <div className={`w-14 h-14 bg-linear-to-br ${card.color} rounded-xl flex items-center justify-center mb-4 text-white text-2xl`}>
                    {card.icon}
                  </div>
                  <h3 className="text-xl font-bold text-white">{card.title}</h3>
                </motion.div>
              </Link>
            ))}
          </div>
        </motion.section>

        {/* CTA Section */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mt-16 text-center bg-linear-to-r from-[#FFCA40]/20 to-[#FFB700]/20 backdrop-blur-xl rounded-2xl p-12 border border-[#FFCA40]/30"
        >
          <h2 className="text-3xl font-bold text-white mb-8">
            {t("about.cta_title")}
          </h2>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/aika"
              className={`inline-flex items-center justify-center px-8 py-4 bg-linear-to-r from-[#FFCA40] to-[#FFB700] text-[#001D58] rounded-full font-bold text-lg shadow-2xl shadow-[#FFCA40]/50 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.03] active:scale-[0.98] ${FOCUS_RING}`}
            >
              {t("about.cta_talk")}
            </Link>
            <Link
              href="/about/research"
              className={`inline-flex items-center justify-center px-8 py-4 bg-white/10 backdrop-blur-md text-white rounded-full font-semibold text-lg border border-white/20 hover:bg-white/20 transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.03] active:scale-[0.98] ${FOCUS_RING}`}
            >
              {t("about.cta_research")}
            </Link>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
