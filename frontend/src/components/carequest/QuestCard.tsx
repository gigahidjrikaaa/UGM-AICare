'use client';

import React from 'react';
import { CheckCircle, Lock, Star } from 'lucide-react';
import { SanctuaryBadge, type SanctuaryTone } from '@/components/ui/SanctuaryPrimitives';
import { useI18n } from '@/i18n/I18nProvider';
import { FOCUS_RING, SANCTUARY_MOTION } from '@/lib/designSystem';
import { cn } from '@/lib/utils';

type QuestDifficulty = 'easy' | 'medium' | 'hard' | 'legendary';

interface QuestCardProps {
  title: string;
  description: string;
  xpReward: number;
  progress: number;
  difficulty: QuestDifficulty;
  category?: string;
  completed?: boolean;
  locked?: boolean;
  onClick?: () => void;
  className?: string;
}

const DIFFICULTY_TONE: Record<QuestDifficulty, SanctuaryTone> = {
  easy: 'sage',
  medium: 'mist',
  hard: 'terracotta',
  legendary: 'gold',
};

/**
 * Calm matte quest card built on Editorial Sanctuary surfaces and GPU progress bars.
 */
export const QuestCard: React.FC<QuestCardProps> = ({
  title,
  description,
  xpReward,
  progress,
  difficulty,
  category,
  completed = false,
  locked = false,
  onClick,
  className,
}) => {
  const { t } = useI18n();
  const clamped = Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0));
  const isInteractive = !locked && typeof onClick === 'function';

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isInteractive) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick();
    }
  };

  return (
    <div
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      onClick={isInteractive ? onClick : undefined}
      onKeyDown={handleKeyDown}
      className={cn(
        'relative overflow-hidden rounded-2xl border bg-[#04112E]/90 p-5 sm:p-6 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]',
        SANCTUARY_MOTION.surface,
        locked
          ? 'cursor-not-allowed border-white/10 opacity-65'
          : completed
            ? 'border-[#6EC4A7]/35'
            : 'border-white/10',
        isInteractive && [
          'cursor-pointer',
          SANCTUARY_MOTION.press,
          SANCTUARY_MOTION.hoverLift,
          '[@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FFCA40]/35',
          FOCUS_RING,
        ],
        className,
      )}
    >
      {locked && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#021029]/80 px-4 text-center">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] text-slate-300">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="text-sm font-medium text-slate-300">
            {t('carequest.locked_hint', 'Complete previous quests')}
          </p>
        </div>
      )}

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {completed && (
              <CheckCircle className="h-5 w-5 shrink-0 text-[#6EC4A7]" aria-hidden="true" />
            )}
            {category && <SanctuaryBadge tone="mist">{category}</SanctuaryBadge>}
          </div>
          <SanctuaryBadge tone={DIFFICULTY_TONE[difficulty]}>
            {difficulty.toUpperCase()}
          </SanctuaryBadge>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-[#F8FAFC]">{title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-300 line-clamp-2">
            {description}
          </p>
        </div>

        {!completed && clamped > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{t('carequest.progress_label', 'Progress')}</span>
              <span className="tabular-nums text-[#8BB8E8]">{Math.round(clamped)}%</span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={Math.round(clamped)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t('carequest.progress_label', 'Progress')}
              className="h-1.5 w-full overflow-hidden rounded-full bg-white/10"
            >
              <div
                className="h-full w-full origin-left rounded-full bg-[#6EC4A7] transition-transform duration-350 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
                style={{ transform: `scaleX(${clamped / 100})` }}
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-white/10 pt-3">
          <div className="flex items-center gap-1.5 text-[#FFCA40]">
            <Star className="h-4 w-4 fill-current" aria-hidden="true" />
            <span className="text-sm font-semibold tabular-nums">
              {xpReward} {t('carequest.xp_unit', 'XP')}
            </span>
          </div>
          {!locked && (
            <span className="text-sm font-medium text-slate-300">
              {completed
                ? t('carequest.completed', 'Completed')
                : t('carequest.start_quest', 'Start quest')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
