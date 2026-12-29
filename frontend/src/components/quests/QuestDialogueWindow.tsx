"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { SanctuaryBadge } from "@/components/ui/SanctuaryPrimitives";
import { SANCTUARY_EASING } from "@/lib/designSystem";
import { cn } from "@/lib/utils";

interface QuestDialogueWindowProps {
  lines: string[];
  tone?: string;
  className?: string;
  title?: string;
  avatarSrc?: string;
}

/**
 * Recessed editorial message well displaying Aika's daily reflection note.
 */
export default function QuestDialogueWindow({
  lines,
  tone,
  className,
  title = "Aika",
  avatarSrc = "/aika-human.webp",
}: QuestDialogueWindowProps) {
  const reduceMotion = !!useReducedMotion();
  if (!lines.length) return null;

  return (
    <motion.div
      initial={reduceMotion ? undefined : { opacity: 0, y: 8 }}
      animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      transition={reduceMotion ? undefined : { duration: 0.22, ease: SANCTUARY_EASING }}
      className={cn("rounded-xl bg-[#021029]/75 p-4 sm:p-5", className)}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/10 sm:h-16 sm:w-16">
          <Image
            src={avatarSrc}
            alt={title}
            fill
            sizes="64px"
            className="object-cover"
            priority
          />
          <span
            className="absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full border-2 border-[#021029] bg-[#6EC4A7]"
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-[#FFCA40]">{title}</span>
            {tone && <SanctuaryBadge tone="mist">{tone}</SanctuaryBadge>}
          </div>
          <div className="mt-2 max-w-[68ch] space-y-2 text-sm leading-relaxed text-[#EFE6D5]">
            {lines.map((line, idx) => (
              <p key={`dialogue-line-${idx}`}>{line}</p>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
