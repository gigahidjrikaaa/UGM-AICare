"use client";

/**
 * Admin UI kit — Low-Arousal Editorial Sanctuary primitives for the admin
 * and counselor consoles.
 *
 * Canonical look:
 *   card    rounded-2xl border-white/10 bg-[#04112E]/90 matte surface
 *   primary gold #FFCA40 with dark ink #000B1F
 *   chips   mineral semantic accents (Terracotta, Sage, Mist Sky, Gold)
 *   fields  rounded-xl border-white/12 bg-[#071A42]/90, gold focus ring
 *
 * All exported API signatures remain stable for leaf pages.
 */

import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type OptionHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  forwardRef,
} from "react";
import { FiRefreshCw } from "react-icons/fi";
import {
  FOCUS_RING,
  SANCTUARY_CONTROLS,
  SANCTUARY_MOTION,
  SANCTUARY_SURFACES,
} from "@/lib/designSystem";

// ---------------------------------------------------------------------------
// Page header
// ---------------------------------------------------------------------------

type AdminPageHeaderProps = {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
};

export function AdminPageHeader({ icon, title, subtitle, actions }: AdminPageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="flex items-center gap-3 text-2xl sm:text-3xl font-semibold tracking-tight text-[#F8FAFC]">
          {icon && <span className="text-[#FFCA40]">{icon}</span>}
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

// ---------------------------------------------------------------------------
// Card
// ---------------------------------------------------------------------------

type AdminCardProps = {
  children: ReactNode;
  className?: string;
};

export function AdminCard({ children, className = "" }: AdminCardProps) {
  return (
    <div
      className={`rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)] ${className}`}
    >
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Button
// ---------------------------------------------------------------------------

export type AdminButtonVariant = "primary" | "secondary" | "accent" | "danger";
export type AdminButtonSize = "sm" | "md";

const BUTTON_BASE = `inline-flex items-center justify-center gap-2 font-semibold ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} disabled:cursor-not-allowed disabled:opacity-55 ${FOCUS_RING}`;

const BUTTON_VARIANTS: Record<AdminButtonVariant, string> = {
  primary:
    "rounded-xl bg-[#FFCA40] text-[#000B1F] shadow-[0_8px_24px_-12px_rgba(255,202,64,0.55)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770]",
  secondary:
    "rounded-xl border border-white/20 bg-transparent text-[#F8FAFC] [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/35 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05]",
  accent:
    "rounded-xl border border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFCA40]/20",
  danger:
    "rounded-xl border border-[#E88D72]/35 bg-[#E88D72]/15 text-[#F7C6B6] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E88D72]/60 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/22",
};

const BUTTON_SIZES: Record<AdminButtonSize, string> = {
  sm: "min-h-9 px-3 py-1.5 text-xs",
  md: "min-h-11 px-5 py-2.5 text-sm",
};

export interface AdminButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
}

export const AdminButton = forwardRef<HTMLButtonElement, AdminButtonProps>(
  function AdminButton({ variant = "secondary", size = "md", className = "", type, ...rest }, ref) {
    return (
      <button
        ref={ref}
        type={type ?? "button"}
        className={`${BUTTON_BASE} ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
        {...rest}
      />
    );
  },
);

// ---------------------------------------------------------------------------
// Status chip + mineral semantic tones
// ---------------------------------------------------------------------------

export type ChipTone =
  | "blue"
  | "amber"
  | "emerald"
  | "rose"
  | "red"
  | "slate"
  | "violet"
  | "orange";

const CHIP_TONES: Record<ChipTone, string> = {
  blue: "bg-[#8BB8E8]/12 text-[#8BB8E8] border-[#8BB8E8]/28",
  amber: "bg-[#FFCA40]/12 text-[#FFCA40] border-[#FFCA40]/30",
  emerald: "bg-[#6EC4A7]/12 text-[#6EC4A7] border-[#6EC4A7]/30",
  rose: "bg-[#E88D72]/13 text-[#E88D72] border-[#E88D72]/32",
  red: "bg-[#E88D72]/15 text-[#F7C6B6] border-[#E88D72]/40",
  slate: "bg-white/[0.04] text-slate-300 border-white/10",
  violet: "bg-[#8BB8E8]/12 text-[#8BB8E8] border-[#8BB8E8]/28",
  orange: "bg-[#E88D72]/13 text-[#E88D72] border-[#E88D72]/32",
};

export function chipClasses(tone: ChipTone): string {
  return `inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${CHIP_TONES[tone]}`;
}

/**
 * Canonical status → mineral tone semantics across the console:
 * new/scheduled/pending/info = Mist Sky (blue) · in_progress/waiting/queued = Gold (amber) ·
 * resolved/completed/active/approved = Sage (emerald) ·
 * cancelled/failed/rejected/critical = Terracotta (rose/red/orange) · closed/no_show = neutral (slate).
 */
export const STATUS_TONE: Record<string, ChipTone> = {
  // cases
  new: "blue",
  in_progress: "amber",
  waiting: "amber",
  resolved: "emerald",
  closed: "slate",
  // appointments
  scheduled: "blue",
  completed: "emerald",
  cancelled: "rose",
  no_show: "slate",
  moved: "blue",
  // campaigns / interventions
  active: "emerald",
  draft: "slate",
  paused: "amber",
  awaiting_approval: "amber",
  pending_review: "amber",
  approved: "emerald",
  rejected: "red",
  sent: "emerald",
  failed: "red",
  // autopilot
  pending: "blue",
  executing: "amber",
  executed: "emerald",
  skipped: "slate",
  expired: "slate",
  // users
  user: "blue",
  counselor: "violet",
  admin: "amber",
  guest: "slate",
};

export function StatusChip({
  status,
  tone,
  label,
  className = "",
}: {
  /** Raw status key — mapped through STATUS_TONE when `tone` not given. */
  status?: string;
  tone?: ChipTone;
  label?: string;
  className?: string;
}) {
  const resolvedTone = tone ?? (status ? STATUS_TONE[status] ?? "slate" : "slate");
  return (
    <span className={`${chipClasses(resolvedTone)} ${className}`}>
      {label ?? status?.replace(/_/g, " ") ?? ""}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Form fields
// ---------------------------------------------------------------------------

const FIELD_BASE = `${SANCTUARY_SURFACES.input} [color-scheme:dark]`;

export const AdminInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function AdminInput({ className = "", ...rest }, ref) {
    return <input ref={ref} className={`${FIELD_BASE} ${className}`} {...rest} />;
  },
);

export const AdminTextarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function AdminTextarea({ className = "", rows = 3, ...rest }, ref) {
    return <textarea ref={ref} rows={rows} className={`${FIELD_BASE} resize-none ${className}`} {...rest} />;
  },
);

export const AdminSelect = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function AdminSelect({ className = "", children, ...rest }, ref) {
    return (
      <select ref={ref} className={`${FIELD_BASE} ${className}`} {...rest}>
        {children}
      </select>
    );
  },
);

/** Option elements need a dark background — render inside AdminSelect. */
export function AdminSelectOption(props: OptionHTMLAttributes<HTMLOptionElement>) {
  return <option className="bg-[#04112E] text-[#F8FAFC]" {...props} />;
}

// ---------------------------------------------------------------------------
// Quick filter chip (toggle)
// ---------------------------------------------------------------------------

export function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING} ${
        active
          ? "border-[#FFCA40]/35 bg-[#FFCA40]/12 text-[#FFCA40]"
          : "border-white/10 bg-[#071A42]/70 text-slate-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC]"
      }`}
    >
      {children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Loading / error / empty
// ---------------------------------------------------------------------------

export function PageSpinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center py-12">
      <div role="status" aria-live="polite" className="text-center">
        <div className="inline-block h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-[#FFCA40] motion-reduce:animate-none" />
        {label && <p className="mt-3 text-sm text-slate-400">{label}</p>}
      </div>
    </div>
  );
}

export function AdminErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" aria-live="assertive" className={`${SANCTUARY_CONTROLS.alertTerracotta} justify-between items-center`}>
      <p className="text-sm">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E88D72]/40 bg-[#E88D72]/15 px-3 py-1.5 text-xs font-semibold text-[#F7C6B6] ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/25 ${FOCUS_RING}`}
        >
          <FiRefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  hint,
}: {
  icon?: ReactNode;
  title: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-12 text-center">
      {icon && <div className="mb-3 flex justify-center text-white/25">{icon}</div>}
      <p className="text-base font-medium text-slate-200">{title}</p>
      {hint && <p className="mt-1 text-sm text-slate-400">{hint}</p>}
    </div>
  );
}

/** Standard section heading inside a page (below the AdminPageHeader). */
export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-[#F8FAFC]">{children}</h2>
      {action}
    </div>
  );
}
