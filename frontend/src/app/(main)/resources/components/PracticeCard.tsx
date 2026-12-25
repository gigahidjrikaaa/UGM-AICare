"use client";

import React from "react";
import { FiArrowRight, FiCheckCircle, FiStar } from "react-icons/fi";

import type { PracticeCardProps } from "../data";

export const PracticeCard = React.memo(function PracticeCard({
  title,
  duration,
  goal,
  steps,
  cta,
}: PracticeCardProps) {
  return (
    <div className="p-5 bg-gradient-to-br from-white/5 via-white/8 to-white/5 border border-white/10 rounded-xl shadow-lg space-y-4">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-[#FFCA40]/10 text-[#FFCA40]">
          <FiStar size={18} />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          <p className="text-xs text-gray-300 uppercase tracking-widest">
            {duration} • {goal}
          </p>
        </div>
      </div>
      <ul className="space-y-2 text-sm text-gray-100">
        {steps.map((step) => (
          <li key={step} className="flex gap-2">
            <FiCheckCircle className="mt-1 flex-shrink-0 text-[#FFCA40]" size={14} />
            <span className="leading-relaxed">{step}</span>
          </li>
        ))}
      </ul>
      {cta && (
        <a
          href={cta.href}
          className="inline-flex items-center px-3 py-2 bg-white/10 hover:bg-white/20 transition-colors rounded-lg text-sm text-white"
        >
          {cta.label}
          <FiArrowRight className="ml-2" />
        </a>
      )}
    </div>
  );
});
