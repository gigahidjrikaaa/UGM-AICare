'use client';

/**
 * Low-Arousal Editorial Sanctuary primitives for the admin console dashboard.
 *
 * - Bezel: matte midnight card container (#04112E/90) with hairline border
 * - Reveal: quiet opacity wrapper (zero scroll-triggered blur/bounce reveals)
 * - Eyebrow: restrained hairline pill metadata tag
 * - ZoneLabel: hairline section divider with muted label
 * - AmbientLayer: intentionally null on operational dashboards (zero canvas/rAF)
 */

import type { Variants } from 'framer-motion';
import type { ReactNode } from 'react';
import { SANCTUARY_EASING } from '@/lib/designSystem';

/** Canonical Sanctuary easing curve. */
export const EASE = SANCTUARY_EASING;

/** Calm variants kept for consumer API compatibility. */
export const staggerParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

export const staggerChild: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: SANCTUARY_EASING },
  },
};

interface RevealProps {
  children: ReactNode;
  index?: number;
  className?: string;
  instant?: boolean;
}

/**
 * Keeps dashboard cards immediately readable without scroll-triggered fade-ins
 * or blur animations, honoring the Editorial Sanctuary motion rules.
 */
export function Reveal({ children, className }: RevealProps) {
  return <div className={className}>{children}</div>;
}

interface BezelProps {
  children: ReactNode;
  className?: string;
  /** Inner surface classes. */
  coreClassName?: string;
  /** Outer shell tint for semantic states (e.g., critical Terracotta border). */
  shellClassName?: string;
  as?: 'div' | 'section' | 'article';
}

/**
 * Matte Editorial Sanctuary card container preserving the Bezel API.
 */
export function Bezel({
  children,
  className = '',
  coreClassName = '',
  shellClassName = '',
  as = 'div',
}: BezelProps) {
  const Tag = as;

  return (
    <Tag
      className={`overflow-hidden rounded-2xl border border-white/10 bg-[#04112E]/90 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)] ${shellClassName} ${className}`}
    >
      <div className={`h-full ${coreClassName}`}>{children}</div>
    </Tag>
  );
}

/** Restrained pill tag for metadata. */
export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#071A42]/80 px-2.5 py-1 text-[11px] font-medium tracking-wide text-slate-300 ${className}`}
    >
      {children}
    </span>
  );
}

/** Hairline divider with a quiet section label. */
export function ZoneLabel({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-4 pt-2">
      <span className="shrink-0 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
        {children}
      </span>
      <div className="h-px flex-1 bg-white/10" />
    </div>
  );
}

/**
 * Operational dashboards render zero ambient orbs, grain, or canvas animations
 * to maintain calm clinical legibility.
 */
export function AmbientLayer() {
  return null;
}
