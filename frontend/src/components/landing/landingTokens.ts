import { FOCUS_RING } from '@/components/ui/a11y';

/**
 * Shared design tokens for the UGM-AICare landing page.
 * Ensures equal left/right content edges, one button grammar,
 * and one matte surface family across all 5 sections.
 */

export const LANDING_CONTAINER = 'mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8';

export const MOTION_TRANSITION =
  'transition-[color,background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none';

export const BTN_PRIMARY = `inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#FFCA40] px-6 py-3 text-sm sm:text-base font-semibold text-[#000B1F] shadow-[0_8px_24px_-12px_rgba(255,202,64,0.55)] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] ${MOTION_TRANSITION} ${FOCUS_RING}`;

export const BTN_SECONDARY = `inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-white/20 bg-transparent px-6 py-3 text-sm sm:text-base font-semibold text-white active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/35 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] ${MOTION_TRANSITION} ${FOCUS_RING}`;

export const SURFACE_FRAME =
  'overflow-hidden rounded-2xl border border-white/10 bg-[#04112E]/90 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]';

export const SURFACE_WELL =
  'rounded-xl border border-white/[0.08] bg-[#021029]/85';

export const TOP_GOLD_HAIRLINE =
  'h-px w-full bg-linear-to-r from-transparent via-[#FFCA40]/45 to-transparent';

export const SECTION_EYEBROW =
  'text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFCA40]';

export const SECTION_H2 =
  'text-balance text-2xl sm:text-3xl lg:text-[2.25rem] font-bold leading-[1.15] tracking-tight text-white';

export const SECTION_LEAD =
  'text-base leading-relaxed text-slate-300';
