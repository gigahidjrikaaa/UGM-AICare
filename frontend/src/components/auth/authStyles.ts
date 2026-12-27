import { FOCUS_RING } from '@/components/ui/a11y';

export const AUTH_LABEL_CLASS =
  'block text-xs font-medium tracking-wide text-white/75 mb-1.5';

const AUTH_INPUT_BASE =
  'w-full rounded-xl bg-[#071A42]/90 border border-white/12 text-sm text-white placeholder:text-white/40 outline-none focus:border-[#FFCA40] focus:ring-2 focus:ring-[#FFCA40]/25 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 transition-[border-color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]';

export const AUTH_INPUT_CLASS = `${AUTH_INPUT_BASE} min-h-11 px-3.5 py-2.5`;

export const AUTH_INPUT_ICON_LEFT = `${AUTH_INPUT_BASE} min-h-11 pl-10 pr-3.5 py-2.5`;

export const AUTH_INPUT_ICON_BOTH = `${AUTH_INPUT_BASE} min-h-11 pl-10 pr-11 py-2.5`;

export const AUTH_SELECT_CLASS = `${AUTH_INPUT_BASE} min-h-11 px-3.5 py-2.5 cursor-pointer`;

export const AUTH_OPTION_CLASS = 'bg-[#04112E] text-white';

export const AUTH_ICON_LEFT =
  'pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 group-focus-within:text-[#FFCA40] transition-colors duration-200';

export const AUTH_TOGGLE_BTN = `absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/45 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white/85 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/5 transition-colors duration-200 ${FOCUS_RING}`;

export const AUTH_PRIMARY_BTN = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#FFCA40] px-5 py-2.5 text-sm font-semibold text-[#001D58] shadow-[0_8px_24px_-12px_rgba(255,202,64,0.55)] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD55C] transition-[background-color,transform,opacity,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100 ${FOCUS_RING}`;

export const AUTH_SECONDARY_BTN = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white/85 active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.08] [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 transition-[background-color,border-color,transform,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${FOCUS_RING}`;

export const AUTH_ERROR_BANNER =
  'mb-5 flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-500/12 px-3.5 py-3 text-sm text-red-200';

export const AUTH_SUCCESS_BANNER =
  'mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-400/30 bg-emerald-500/12 px-3.5 py-3 text-sm text-emerald-200';
