"use client";

import React from "react";
import { motion } from "framer-motion";
import { FOCUS_RING } from "@/components/ui/a11y";

import { PLATFORM_FACTS } from "../constants";

interface PlatformFactsCarouselProps {
  factIndex: number;
  onSelect: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
}

export const PlatformFactsCarousel = React.memo(function PlatformFactsCarousel({
  factIndex,
  onSelect,
  onPrev,
  onNext,
}: PlatformFactsCarouselProps) {
  const currentFact = PLATFORM_FACTS[factIndex];
  const ActiveIcon = currentFact.icon;

  return (
    <div className="hidden lg:flex lg:w-1/3 flex-col justify-center relative overflow-hidden z-10">
      <div className="relative z-10 h-full flex flex-col justify-center p-8">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-white mb-3">
            Dibuat untuk mahasiswa UGM
          </h2>
          <p className="text-white/70 text-sm">
            Apa yang dilakukan UGM-AICare, dan apa yang bukan.
          </p>
        </div>

        <motion.div
          key={factIndex}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.7 }}
          className="relative flex flex-col items-center"
        >
          <div className="w-full max-w-80 rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-white/8 backdrop-blur-md">
            <div className="w-full bg-linear-to-br from-[#FFCA40]/20 to-[#001d58]/60 flex items-center justify-center py-12">
              <span className="w-20 h-20 rounded-2xl bg-white/10 flex items-center justify-center text-[#FFCA40]">
                <ActiveIcon className="w-10 h-10" />
              </span>
            </div>

            <div className="p-6 text-white">
              <h3 className="text-xl font-bold mb-2">{currentFact.title}</h3>
              <p className="text-white/80 text-sm leading-relaxed">
                {currentFact.message}
              </p>
            </div>
          </div>
        </motion.div>

        <div className="flex justify-center mt-8 space-x-2">
          {PLATFORM_FACTS.map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => onSelect(index)}
              aria-label={`Lihat info ${index + 1}`}
              className={`w-2 h-2 rounded-full transition-[background-color,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING} ${
                index === factIndex
                  ? "bg-[#FFCA40] scale-125"
                  : "bg-white/30 hover:bg-white/50"
              }`}
            />
          ))}
        </div>

        <div className="flex justify-between items-center mt-6 px-4">
          <button
            type="button"
            onClick={onPrev}
            className={`min-h-11 min-w-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
            aria-label="Info sebelumnya"
          >
            <span className="text-white text-sm">‹</span>
          </button>
          <span className="text-white/50 text-xs">
            {factIndex + 1} / {PLATFORM_FACTS.length}
          </span>
          <button
            type="button"
            onClick={onNext}
            className={`min-h-11 min-w-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
            aria-label="Info berikutnya"
          >
            <span className="text-white text-sm">›</span>
          </button>
        </div>
      </div>
    </div>
  );
});
