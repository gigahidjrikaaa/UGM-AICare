"use client";

import React from "react";
import Link from "next/link";
import { BsChatDots } from "react-icons/bs";
import {
  FiAlertTriangle,
  FiArrowRight,
  FiBookOpen,
  FiHeart,
  FiMessageCircle,
  FiMonitor,
  FiPhone,
} from "react-icons/fi";

import ResourceCard from "@/components/ui/ResourceCard";
import { IMMEDIATE_HELP_CONTACTS } from "@/lib/crisisContacts";

import { InterventionPlansSection } from "./components/InterventionPlansSection";
import { PracticeCard } from "./components/PracticeCard";
import { nationalResources, selfGuidedPractices, ugmResources } from "./data";

export default function SupportHubPage() {
  return (
    <div className="relative min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white">
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12 sm:pb-16 space-y-16">
        <header className="space-y-6 text-center">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
            UGM Mental Health Resources
          </h1>
          <p className="text-base sm:text-lg text-gray-300 max-w-2xl mx-auto">
            Trusted campus contacts, national hotlines, and self-guided practices.
          </p>
        </header>

        <section className="bg-gradient-to-r from-[#001D58] to-[#003580] border-2 border-[#FFCA40]/30 rounded-2xl p-6 sm:p-8 shadow-2xl shadow-[#FFCA40]/10">
          <div className="flex flex-col md:flex-row gap-6 items-center">
            <div className="flex-shrink-0">
              <div className="relative">
                <div className="absolute inset-0 bg-[#FFCA40] blur-xl opacity-30 rounded-full" />
                <div className="relative p-4 bg-[#FFCA40] rounded-2xl">
                  <BsChatDots size={32} className="text-[#001D58]" />
                </div>
              </div>
            </div>
            <div className="flex-1 text-center md:text-left">
              <h2 className="text-2xl font-bold text-white mb-2 flex items-center justify-center md:justify-start gap-2">
                <FiMessageCircle className="text-[#FFCA40]" />
                Need Help Right Now?
              </h2>
              <p className="text-gray-200 text-sm sm:text-base leading-relaxed">
                Talk to <span className="font-semibold text-[#FFCA40]">Aika</span> to sort out what&apos;s going on, and get suggestions for next steps and resources that fit your situation.
              </p>
            </div>
            <div className="flex-shrink-0">
              <Link
                href="/aika"
                className="group relative inline-flex items-center gap-3 px-6 py-4 bg-[#FFCA40] hover:bg-[#FFD770] text-[#001D58] font-bold rounded-xl shadow-lg shadow-[#FFCA40]/30 hover:shadow-[#FFCA40]/50 transition-[transform,background-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] transform hover:scale-105"
              >
                <BsChatDots size={20} />
                <span>Talk to Aika</span>
                <FiArrowRight className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </section>

        <section
          className="bg-red-700/80 border border-red-500/60 rounded-2xl p-6 sm:p-7 shadow-xl text-white flex flex-col sm:flex-row gap-5"
          id="immediate-help"
        >
          <div className="sm:w-1/4 flex items-start gap-3">
            <div className="p-3 bg-red-600/80 rounded-xl shadow-inner">
              <FiAlertTriangle size={28} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Emergency Crisis Support</h2>
              <p className="text-sm text-red-100/90">
                If you are in immediate danger or crisis, contact emergency services right away. These lines are available 24/7.
              </p>
            </div>
          </div>
          <div className="sm:w-3/4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {IMMEDIATE_HELP_CONTACTS.map((contact) => {
              const isWhatsApp = Boolean(contact.whatsappHref);
              const href = contact.whatsappHref ?? contact.telHref;
              return (
                <a
                  key={contact.id}
                  href={href}
                  target={isWhatsApp ? "_blank" : undefined}
                  rel={isWhatsApp ? "noopener noreferrer" : undefined}
                  className="flex items-center justify-between px-4 py-3 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-white/10 shrink-0">
                      {contact.id === "ugm-crisis-center" ? <FiHeart /> : <FiPhone />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{contact.shortLabel}</p>
                      <p className="text-xs text-red-100/90 tabular-nums">
                        {isWhatsApp ? `WhatsApp/Call: ${contact.displayPhone}` : `Call: ${contact.displayPhone}`}
                      </p>
                      {contact.extensionHintEn && (
                        <p className="text-[11px] text-red-100/80">{contact.extensionHintEn}</p>
                      )}
                    </div>
                  </div>
                  <FiArrowRight className="shrink-0" />
                </a>
              );
            })}
          </div>
        </section>

        <InterventionPlansSection />

        <section className="space-y-6" id="self-guided">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#FFCA40]/10 text-[#FFCA40]">
              <FiMonitor />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-white">Self-guided practices</h2>
              <p className="text-sm text-gray-300">
                Try short exercises to calm your body, reflect, or prepare for tomorrow.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {selfGuidedPractices.map((practice) => (
              <PracticeCard key={practice.title} {...practice} />
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#FFCA40]/10 text-[#FFCA40]">
              <FiBookOpen />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-white">Professional support contacts</h2>
              <p className="text-sm text-gray-300">
                Reach out for one-on-one counseling, workshops, or crisis support when you need more help.
              </p>
            </div>
          </div>
          <div className="space-y-10">
            <div>
              <h3 className="text-lg font-semibold text-gray-200 mb-4">On-campus support (UGM)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {ugmResources.map((resource) => (
                  <ResourceCard key={resource.name} {...resource} />
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-200 mb-4">National helplines (Indonesia)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {nationalResources.map((resource) => (
                  <ResourceCard key={resource.name} {...resource} />
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#FFCA40]/10 text-[#FFCA40]">
              <FiBookOpen />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-white">Workshops & peer circles</h2>
              <p className="text-sm text-gray-300">
                Join a live session to learn coping strategies and connect with others.
              </p>
            </div>
          </div>
          <a
            href="https://hpu.ugm.ac.id"
            target="_blank"
            rel="noopener noreferrer"
            className="block p-5 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors"
          >
            <h3 className="text-lg font-semibold text-white">HPU UGM — Health Promoting University</h3>
            <p className="text-sm text-gray-300 leading-relaxed mt-1">
              HPU UGM runs mental-health workshops and peer programmes throughout the semester.
              Check their site for the current schedule — we don&apos;t list dated events here so
              you always get the real, up-to-date calendar.
            </p>
            <span className="text-xs text-[#FFCA40] inline-flex items-center mt-3">
              Open HPU UGM <FiArrowRight className="ml-1" />
            </span>
          </a>
        </section>
      </div>
    </div>
  );
}
