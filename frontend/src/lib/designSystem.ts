import { FOCUS_RING } from '@/components/ui/a11y';

export { FOCUS_RING };

/**
 * Canonical design tokens for UGM-AICare's Low-Arousal Editorial Sanctuary theme.
 * Palette budget (60 / 30 / 10):
 * - 60% matte midnight navy grounds (`canvas`, `deep`, `card`, `input`)
 * - 30% neutral ink (`#F8FAFC`, `parchment`, slate-300/400) & hairlines (`white/10`)
 * - 10% brand gold + 3 muted mineral semantic accents (`sage`, `terracotta`, `mist`)
 */
export const SANCTUARY_COLORS = {
  canvas: '#001D58',
  deep: '#021029',
  card: '#04112E',
  input: '#071A42',
  gold: '#FFCA40',
  goldHover: '#FFD770',
  inkOnGold: '#000B1F',
  sage: '#6EC4A7',
  terracotta: '#E88D72',
  mist: '#8BB8E8',
  parchment: '#EFE6D5',
} as const;

export const SANCTUARY_EASING = [0.23, 1, 0.32, 1] as const;

export const SANCTUARY_LAYOUT = {
  container: 'mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8',
  sectionY: 'py-20 lg:py-24',
  scrollMargin: 'scroll-mt-20',
} as const;

export const SANCTUARY_MOTION = {
  control:
    'transition-[color,background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
  surface:
    'transition-[border-color,background-color,box-shadow,transform] duration-220 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
  press: 'active:scale-[0.97] disabled:active:scale-100',
  hoverLift: '[@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5',
} as const;

export const SANCTUARY_SURFACES = {
  frame:
    'overflow-hidden rounded-2xl border border-white/10 bg-[#04112E]/90 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]',
  well: 'rounded-xl bg-[#021029]/70',
  input:
    'w-full min-h-11 rounded-xl border border-white/12 bg-[#071A42]/90 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 outline-none focus:border-[#FFCA40] focus:ring-2 focus:ring-[#FFCA40]/25 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 transition-[border-color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
  topGoldHairline:
    'h-px w-full bg-linear-to-r from-transparent via-[#FFCA40]/45 to-transparent',
  hairlineDivider: 'divide-y divide-white/10 border-y border-white/10',
} as const;

const BUTTON_BASE = `inline-flex items-center justify-center gap-2 rounded-xl font-semibold ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} disabled:opacity-55 disabled:cursor-not-allowed ${FOCUS_RING}`;

export const SANCTUARY_CONTROLS = {
  btnPrimary: `${BUTTON_BASE} min-h-12 w-full sm:w-auto bg-[#FFCA40] px-6 py-3 text-sm sm:text-base text-[#000B1F] shadow-[0_8px_24px_-12px_rgba(255,202,64,0.55)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770]`,
  btnSecondary: `${BUTTON_BASE} min-h-12 w-full sm:w-auto border border-white/20 bg-transparent px-6 py-3 text-sm sm:text-base text-white [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/35 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05]`,
  btnGhost: `${BUTTON_BASE} min-h-10 bg-transparent px-3 py-2 text-sm text-slate-200 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white`,
  btnTerracotta: `${BUTTON_BASE} min-h-11 border border-[#E88D72]/35 bg-[#E88D72]/15 px-4 py-2.5 text-sm text-[#F7C6B6] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E88D72]/60 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/22`,

  badgeSage:
    'inline-flex items-center gap-1.5 rounded-lg border border-[#6EC4A7]/30 bg-[#6EC4A7]/12 px-2.5 py-1 text-[11px] font-medium text-[#6EC4A7]',
  badgeMist:
    'inline-flex items-center gap-1.5 rounded-lg border border-[#8BB8E8]/28 bg-[#8BB8E8]/12 px-2.5 py-1 text-[11px] font-medium text-[#8BB8E8]',
  badgeTerracotta:
    'inline-flex items-center gap-1.5 rounded-lg border border-[#E88D72]/32 bg-[#E88D72]/13 px-2.5 py-1 text-[11px] font-medium text-[#E88D72]',
  badgeGold:
    'inline-flex items-center gap-1.5 rounded-lg border border-[#FFCA40]/30 bg-[#FFCA40]/12 px-2.5 py-1 text-[11px] font-medium text-[#FFCA40]',
  badgeNeutral:
    'inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-300',

  alertTerracotta:
    'flex items-start gap-2.5 rounded-xl border border-[#E88D72]/35 bg-[#E88D72]/13 px-3.5 py-3 text-sm text-[#F7C6B6]',
  alertSage:
    'flex items-start gap-2.5 rounded-xl border border-[#6EC4A7]/30 bg-[#6EC4A7]/12 px-3.5 py-3 text-sm text-[#B8E6D6]',
  alertMist:
    'flex items-start gap-2.5 rounded-xl border border-[#8BB8E8]/28 bg-[#8BB8E8]/12 px-3.5 py-3 text-sm text-[#CFE2F7]',
} as const;
