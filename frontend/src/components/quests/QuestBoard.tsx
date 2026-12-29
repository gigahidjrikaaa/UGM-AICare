"use client";

import { useCallback } from "react";
import { toast } from "react-hot-toast";
import {
  BiSmile,
  FiCheckCircle,
  FiClock,
  FiRefreshCw,
  FiTrendingUp,
  FiZap,
} from "@/icons";
import {
  SanctuaryBadge,
  SanctuaryCard,
  type SanctuaryTone,
} from "@/components/ui/SanctuaryPrimitives";
import {
  useCompleteQuest,
  useDailyMessage,
  useTodayQuests,
  useWellnessState,
} from "@/hooks/useQuests";
import { useI18n } from "@/i18n/I18nProvider";
import { FOCUS_RING, SANCTUARY_MOTION, SANCTUARY_SURFACES } from "@/lib/designSystem";
import type { QuestInstance } from "@/types/quests";
import QuestDialogueWindow from "./QuestDialogueWindow";

interface QuestBoardProps {
  className?: string;
}

type TranslateFn = (key: string, fallback?: string) => string;

const formatMetric = (value: number | null | undefined, digits: number) =>
  (typeof value === "number" ? value : 0).toFixed(digits);

const STATUS_CONFIG: Record<string, { labelKey: string; fallback: string; tone: SanctuaryTone }> = {
  active: { labelKey: "quests.status.active", fallback: "Active", tone: "gold" },
  completed: { labelKey: "quests.status.completed", fallback: "Completed", tone: "sage" },
  expired: { labelKey: "quests.status.expired", fallback: "Expired", tone: "terracotta" },
  cancelled: { labelKey: "quests.status.cancelled", fallback: "Cancelled", tone: "neutral" },
};

function formatTimeRemaining(quest: QuestInstance, t: TranslateFn): string {
  if (quest.status !== "active") return "";
  const diffMs = new Date(quest.expires_at).getTime() - Date.now();
  if (diffMs <= 0) return t("quests.time.ending_soon", "Ending soon");
  const diffMinutes = Math.round(diffMs / 60000);
  if (diffMinutes < 60) {
    return t("quests.time.minutes_left", "{minutes} min left").replace(
      "{minutes}",
      String(diffMinutes),
    );
  }
  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;
  return t("quests.time.hours_minutes_left", "{hours}h {minutes}m left")
    .replace("{hours}", String(hours))
    .replace("{minutes}", String(minutes));
}

function QuestItem({
  quest,
  onComplete,
  isCompleting,
  t,
}: {
  quest: QuestInstance;
  onComplete: (questId: number) => Promise<void>;
  isCompleting: boolean;
  t: TranslateFn;
}) {
  const statusInfo = STATUS_CONFIG[quest.status] ?? STATUS_CONFIG.active;
  const timeRemaining = formatTimeRemaining(quest, t);
  const canComplete = quest.status === "active" && !isCompleting;

  return (
    <div className={`${SANCTUARY_SURFACES.well} flex h-full flex-col justify-between p-4 sm:p-5`}>
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
            <FiZap className="h-4 w-4 shrink-0 text-[#FFCA40]" aria-hidden="true" />
            <span>{quest.template.name}</span>
          </h3>
          <SanctuaryBadge tone={statusInfo.tone} className="shrink-0">
            {t(statusInfo.labelKey, statusInfo.fallback)}
          </SanctuaryBadge>
        </div>

        <p className="text-sm leading-relaxed text-slate-300">
          {quest.template.short_description}
        </p>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1 rounded-lg bg-white/[0.04] px-2 py-1 tabular-nums">
            <FiClock className="h-3 w-3 text-[#8BB8E8]" aria-hidden="true" />
            {t("quests.duration_min", "{minutes} min").replace(
              "{minutes}",
              String(quest.template.recommended_duration_minutes),
            )}
          </span>
          {quest.compassion_mode && (
            <SanctuaryBadge tone="sage">
              <FiRefreshCw className="h-3 w-3" aria-hidden="true" />
              {t("quests.compassion_mode", "Compassion Mode")}
            </SanctuaryBadge>
          )}
          {timeRemaining && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-white/[0.04] px-2 py-1 tabular-nums">
              <FiTrendingUp className="h-3 w-3 text-[#FFCA40]" aria-hidden="true" />
              {timeRemaining}
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 border-t border-white/10 pt-4">
        <button
          type="button"
          disabled={!canComplete}
          onClick={() => onComplete(quest.id)}
          className={`inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#FFCA40] px-4 py-2 text-sm font-semibold text-[#000B1F] shadow-[0_8px_24px_-12px_rgba(255,202,64,0.45)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FFD770] disabled:cursor-not-allowed disabled:bg-white/[0.06] disabled:text-slate-400 disabled:shadow-none ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.press} ${FOCUS_RING}`}
        >
          <FiCheckCircle className="h-4 w-4" aria-hidden="true" />
          {quest.status === "completed"
            ? t("quests.btn.completed", "Quest Completed")
            : isCompleting
              ? t("quests.btn.processing", "Processing...")
              : t("quests.btn.complete", "Complete Quest")}
        </button>
      </div>
    </div>
  );
}

/**
 * Daily Quest Board styled with matte Sanctuary surfaces and mineral semantic badges.
 */
export default function QuestBoard({ className }: QuestBoardProps) {
  const { t } = useI18n();
  const { data: quests, isLoading: questsLoading } = useTodayQuests();
  const { data: wellness } = useWellnessState();
  const { data: dailyMessage } = useDailyMessage();
  const completeQuestMutation = useCompleteQuest();

  const normalizeMessage = useCallback((raw: unknown): string[] => {
    if (raw == null || typeof raw === "number" || typeof raw === "boolean") {
      return [];
    }
    if (typeof raw === "string") {
      return raw
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && line !== "0");
    }
    if (Array.isArray(raw)) {
      return raw.flatMap((entry) => normalizeMessage(entry)).filter((line) => line.length > 0 && line !== "0");
    }
    if (typeof raw === "object") {
      const possible = raw as Record<string, unknown>;
      const candidateKeys = ["text", "message", "content", "value"];
      const collected = candidateKeys
        .filter((key) => key in possible)
        .map((key) => possible[key]);
      const source = collected.length > 0 ? collected : Object.values(possible);
      return source.flatMap((value) => normalizeMessage(value)).filter((line) => line.length > 0 && line !== "0");
    }
    return [];
  }, []);

  const rawLines = normalizeMessage(dailyMessage?.message);
  const isRawApiError = (line: string) =>
    /error:\s*all gemini|INVALID_ARGUMENT|API key not valid|googleapis\.com|google\.rpc\.ErrorInfo|'code':\s*4\d\d|"code":\s*4\d\d/i.test(
      line,
    );
  const sanitizedLines = rawLines.filter((line) => !isRawApiError(line));
  const dialogueLines =
    dailyMessage && sanitizedLines.length === 0
      ? [
          t(
            "quests.daily_fallback",
            "Take a slow breath. One small step today is already enough.",
          ),
        ]
      : sanitizedLines;

  const handleComplete = useCallback(
    async (questId: number) => {
      try {
        const response = await completeQuestMutation.mutateAsync({ questId, payload: {} });
        toast.success(
          t("quests.toast.success", "Quest completed! +{xp} XP, +{joy} JOY")
            .replace("{xp}", String(response.reward.xp))
            .replace("{joy}", String(response.reward.joy)),
        );
      } catch (error) {
        console.error(error);
        toast.error(t("quests.toast.error", "Failed to complete quest. Please try again later."));
      }
    },
    [completeQuestMutation, t],
  );

  return (
    <SanctuaryCard as="section" className={className}>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[#F8FAFC] sm:text-2xl">
            {t("quests.board.title", "Quest Board")}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {t("quests.board.subtitle", "Daily steps prepared by Aika to help keep you balanced.")}
          </p>
        </div>

        {wellness && (
          <div
            className={`${SANCTUARY_SURFACES.well} flex items-center gap-3 px-4 py-2.5 text-sm text-slate-200`}
          >
            <BiSmile className="h-5 w-5 shrink-0 text-[#6EC4A7]" aria-hidden="true" />
            <div className="leading-tight">
              <p className="font-semibold tabular-nums text-[#F8FAFC]">
                {t("quests.streak_days", "{count} day streak").replace(
                  "{count}",
                  String(wellness.current_streak),
                )}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs tabular-nums text-slate-400">
                <span className="text-[#6EC4A7]">
                  Harmony {formatMetric(wellness.harmony_score, 1)}
                </span>
                <span className="text-white/20" aria-hidden="true">&bull;</span>
                <span className="text-[#FFCA40]">
                  JOY {formatMetric(wellness.joy_balance, 0)}
                </span>
                <span className="text-white/20" aria-hidden="true">&bull;</span>
                <span className="text-[#8BB8E8]">
                  CARE {formatMetric(wellness.care_balance, 2)}
                </span>
              </p>
            </div>
          </div>
        )}
      </div>

      {dailyMessage && dialogueLines.length > 0 && (
        <div className="mt-6">
          <QuestDialogueWindow lines={dialogueLines} tone={dailyMessage.tone} />
        </div>
      )}

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {questsLoading && (
          <div className={`${SANCTUARY_SURFACES.well} p-4 text-sm text-slate-400 md:col-span-3`}>
            {t("quests.loading", "Loading daily quests...")}
          </div>
        )}
        {!questsLoading && quests && quests.length === 0 && (
          <div className={`${SANCTUARY_SURFACES.well} p-4 text-sm text-slate-300 md:col-span-3`}>
            {t(
              "quests.empty",
              "No quests today. Reach out to a counselor if you need extra support.",
            )}
          </div>
        )}
        {!questsLoading &&
          quests &&
          quests.map((quest) => (
            <QuestItem
              key={quest.id}
              quest={quest}
              isCompleting={completeQuestMutation.isPending}
              onComplete={handleComplete}
              t={t}
            />
          ))}
      </div>
    </SanctuaryCard>
  );
}
