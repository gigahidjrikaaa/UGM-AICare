"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";

import { MENTAL_HEALTH_TIPS, SIGNIN_TRUST_STATS } from "../constants";

interface SignInInfoPanelProps {
  tipIndex: number;
  onSelectTip: (index: number) => void;
}

export const SignInInfoPanel = React.memo(function SignInInfoPanel({
  tipIndex,
  onSelectTip,
}: SignInInfoPanelProps) {
  const currentTip = MENTAL_HEALTH_TIPS[tipIndex];
  const ActiveIcon = currentTip.icon;

  return (
    <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden z-10">
      <div className="flex flex-col justify-between px-12 py-12 w-full">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FFCA40]/90 flex items-center justify-center shadow-[0_0_25px_rgba(255,202,64,0.25)]">
            <Image
              src="/aicare_logo.png"
              alt="UGM-AICare"
              width={28}
              height={28}
              className="w-7 h-7"
            />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Dukungan yang stabil, untuk kehidupan kampus</h2>
          </div>
        </div>

        <div className="mt-10 space-y-6">
          <div className="rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl p-8 shadow-[0_25px_80px_rgba(0,0,0,0.35)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-[#FFCA40]">
                <ActiveIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white">{currentTip.title}</h3>
              </div>
            </div>
            <motion.p
              key={tipIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="text-white/80 text-base leading-relaxed mt-4"
            >
              {currentTip.message}
            </motion.p>

            <div className="flex gap-2 mt-6">
              {MENTAL_HEALTH_TIPS.map((tip, index) => (
                <button
                  key={tip.title}
                  type="button"
                  onClick={() => onSelectTip(index)}
                  aria-label={`Lihat info ${index + 1}: ${tip.title}`}
                  className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                    index === tipIndex ? "w-8 bg-[#FFCA40]" : "w-2 bg-white/20 hover:bg-white/40"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            {SIGNIN_TRUST_STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-center backdrop-blur"
              >
                <p className="text-sm font-bold text-white">{stat.value}</p>
                <p className="text-xs text-white/60 uppercase tracking-wider">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});
