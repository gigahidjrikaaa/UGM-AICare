import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import {
  FOCUS_RING,
  SANCTUARY_CONTROLS,
  SANCTUARY_MOTION,
  SANCTUARY_SURFACES,
} from '@/lib/designSystem';

export type SanctuaryTone = 'sage' | 'mist' | 'terracotta' | 'gold' | 'neutral';
export type SanctuaryAlertTone = 'terracotta' | 'sage' | 'mist';
export type SanctuaryButtonVariant = 'primary' | 'secondary' | 'ghost' | 'terracotta';
export type SanctuaryButtonSize = 'sm' | 'md' | 'lg';

function joinClasses(...classes: Array<string | undefined | false>): string {
  return classes.filter(Boolean).join(' ');
}

interface SanctuaryCardProps extends HTMLAttributes<HTMLElement> {
  accentTop?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  as?: 'div' | 'section' | 'aside';
  children: ReactNode;
}

const CARD_PADDING_CLASS: Record<NonNullable<SanctuaryCardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8 lg:p-10',
};

export function SanctuaryCard({
  accentTop = false,
  padding = 'md',
  as: Tag = 'div',
  className,
  children,
  ...rest
}: SanctuaryCardProps) {
  return (
    <Tag className={joinClasses(SANCTUARY_SURFACES.frame, className)} {...rest}>
      {accentTop ? (
        <div
          data-testid="sanctuary-card-accent"
          className={SANCTUARY_SURFACES.topGoldHairline}
          aria-hidden="true"
        />
      ) : null}
      <div className={CARD_PADDING_CLASS[padding]}>{children}</div>
    </Tag>
  );
}

interface SanctuaryBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: SanctuaryTone;
  children: ReactNode;
}

const BADGE_CLASS_BY_TONE: Record<SanctuaryTone, string> = {
  sage: SANCTUARY_CONTROLS.badgeSage,
  mist: SANCTUARY_CONTROLS.badgeMist,
  terracotta: SANCTUARY_CONTROLS.badgeTerracotta,
  gold: SANCTUARY_CONTROLS.badgeGold,
  neutral: SANCTUARY_CONTROLS.badgeNeutral,
};

export function SanctuaryBadge({
  tone = 'neutral',
  className,
  children,
  ...rest
}: SanctuaryBadgeProps) {
  return (
    <span className={joinClasses(BADGE_CLASS_BY_TONE[tone], className)} {...rest}>
      {children}
    </span>
  );
}

interface SanctuaryAlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: SanctuaryAlertTone;
  children: ReactNode;
}

const ALERT_CLASS_BY_TONE: Record<SanctuaryAlertTone, string> = {
  terracotta: SANCTUARY_CONTROLS.alertTerracotta,
  sage: SANCTUARY_CONTROLS.alertSage,
  mist: SANCTUARY_CONTROLS.alertMist,
};

export function SanctuaryAlert({
  tone = 'mist',
  className,
  children,
  ...rest
}: SanctuaryAlertProps) {
  const isUrgent = tone === 'terracotta';
  return (
    <div
      role={isUrgent ? 'alert' : 'status'}
      aria-live={isUrgent ? 'assertive' : 'polite'}
      className={joinClasses(ALERT_CLASS_BY_TONE[tone], className)}
      {...rest}
    >
      {children}
    </div>
  );
}

interface SanctuaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: SanctuaryButtonVariant;
  size?: SanctuaryButtonSize;
  children: ReactNode;
}

const BUTTON_VARIANT_CLASS: Record<SanctuaryButtonVariant, string> = {
  primary:
    'bg-[#FFCA40] text-[#000B1F] shadow-[0_8px_24px_-12px_rgba(255,202,64,0.55)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770]',
  secondary:
    'border border-white/20 bg-transparent text-white [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/35 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05]',
  ghost:
    'bg-transparent text-slate-200 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white',
  terracotta:
    'border border-[#E88D72]/35 bg-[#E88D72]/15 text-[#F7C6B6] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E88D72]/60 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E88D72]/22',
};

const BUTTON_SIZE_CLASS: Record<SanctuaryButtonSize, string> = {
  sm: 'min-h-10 px-3.5 py-2 text-xs',
  md: 'min-h-11 px-5 py-2.5 text-sm',
  lg: 'min-h-12 px-6 py-3 text-sm sm:text-base',
};

export function SanctuaryButton({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className,
  children,
  ...rest
}: SanctuaryButtonProps) {
  return (
    <button
      type={type}
      className={joinClasses(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold',
        SANCTUARY_MOTION.control,
        SANCTUARY_MOTION.press,
        'disabled:cursor-not-allowed disabled:opacity-55',
        FOCUS_RING,
        BUTTON_VARIANT_CLASS[variant],
        BUTTON_SIZE_CLASS[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
