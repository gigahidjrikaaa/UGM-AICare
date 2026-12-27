"use client";

import { useCallback } from "react";
import { toast } from "react-hot-toast";
import {
  FiCheckCircle,
  FiClock,
  FiRefreshCw,
  FiTrendingUp,
  FiZap,
  BiSmile,
} from "@/icons";
import {
  useCompleteQuest,
  useDailyMessage,
  useTodayQuests,
  useWellnessState,
} from "@/hooks/useQuests";
import { useI18n } from "@/i18n/I18nProvider";
import type { QuestInstance } from "@/types/quests";
import QuestDialogueWindow from "./QuestDialogueWindow";

interface QuestBoardProps {
  className?: string;
}

type TranslateFn = (key: string, fallback?: string) => string;

const formatMetric = (value: number | null | undefined, digits: number) =>
  (typeof value === "number" ? value : 0).toFixed(digits);

const STATUS_CONFIG: Record<string, { labelKey: string; fallback: string; toneClass: string }> = {
  active: { labelKey: "quests.status.active", fallback: "Aktif", toneClass: "text-[#FFCA40]" },
  completed: { labelKey: "quests.status.completed", fallback: "Selesai", toneClass: "text-emerald-300" },
  expired: { labelKey: "quests.status.expired", fallback: "Lewat", toneClass: "text-red-300" },
  cancelled: { labelKey: "quests.status.cancelled", fallback: "Dibatalkan", toneClass: "text-white/50" },
};

function formatTimeRemaining(quest: QuestInstance, t: TranslateFn): string {
  if (quest.status !== "active") return "";
  const expires = new Date(quest.expires_at);
  const now = new Date();
  const diffMs = expires.getTime() - now.getTime();
  if (diffMs <= 0) return t("quests.time.ending_soon", "Berakhir segera");
  const diffMinutes = Math.round(diffMs / 60000);
  if (diffMinutes < 60) {
    return t("quests.time.minutes_left", "{minutes} menit lagi").replace(
      "{minutes}",
      String(diffMinutes),
    );
  }
  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;
  return t("quests.time.hours_minutes_left", "{hours} jam {minutes} menit lagi")
    .replace("{hours}", String(hours))
    .replace("{minutes}", String(minutes));
}

function QuestCard({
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
    <div className="flex h-full flex-col justify-between rounded-2xl border border-white/10 bg-[#071A42]/75 p-4 shadow-lg transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-[#FFCA40]/40">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm font-semibold text-white">
            <FiZap className="h-4 w-4 text-[#FFCA40]" />
            {quest.template.name}
          </span>
          <span className={`text-xs font-medium uppercase tracking-wide ${statusInfo.toneClass}`}>
            {t(statusInfo.labelKey, statusInfo.fallback)}
          </span>
        </div>
        <p className="text-sm text-white/70">{quest.template.short_description}</p>
        <div className="flex flex-wrap items-center gap-3 text-xs text-white/50">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2 py-1">
            <FiClock className="h-3 w-3" />
            {t("quests.duration_min", "{minutes} menit").replace(
              "{minutes}",
              String(quest.template.recommended_duration_minutes),
            )}
          </span>
          {quest.compassion_mode && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-1 text-rose-200">
              <FiRefreshCw className="h-3 w-3" />
              {t("quests.compassion_mode", "Mode Belas Kasih")}
            </span>
          )}
          {timeRemaining && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2 py-1">
              <FiTrendingUp className="h-3 w-3" />
              {timeRemaining}
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        disabled={!canComplete}
        onClick={() => onComplete(quest.id)}
        className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#FFCA40] to-[#FFD55C] px-4 py-2 text-sm font-semibold text-[#001D58] shadow-lg shadow-[#FFCA40]/25 transition-shadow duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:shadow-[#FFCA40]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] focus-visible:ring-offset-2 focus-visible:ring-offset-[#001D58] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <FiCheckCircle className="h-4 w-4" />
        {quest.status === "completed"
          ? t("quests.btn.completed", "Quest Selesai")
          : isCompleting
            ? t("quests.btn.processing", "Memproses...")
            : t("quests.btn.complete", "Selesaikan Quest")}
      </button>
    </div>
  );
}

export default function QuestBoard({ className }: QuestBoardProps) {
  const { t } = useI18n();
  const { data: quests, isLoading: questsLoading } = useTodayQuests();
  const { data: wellness } = useWellnessState();
  const { data: dailyMessage } = useDailyMessage();
  const completeQuestMutation = useCompleteQuest();

  const normalizeMessage = useCallback((raw: unknown): string[] => {
    if (raw == null) {
      return [];
    }

    if (typeof raw === "string") {
      return raw
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && line !== "0");
    }

    if (typeof raw === "number" || typeof raw === "boolean") {
      return [];
    }

    if (Array.isArray(raw)) {
      return raw.flatMap((entry) => normalizeMessage(entry)).filter((line) => line.length > 0 && line !== "0");
    }

    if (typeof raw === "object") {
      const possible = raw as Record<string, unknown>;
      const candidateKeys = ["text", "message", "content", "value"];
      const collected = candidateKeys
        .filter((key) => key in possible)
        .map((key) => possible[key] as unknown);

      if (collected.length === 0) {
        return Object.values(possible)
          .flatMap((value) => normalizeMessage(value))
          .filter((line) => line.length > 0 && line !== "0");
      }

      return collected.flatMap((value) => normalizeMessage(value)).filter((line) => line.length > 0 && line !== "0");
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
            "Ambil napas sejenak. Satu langkah kecil hari ini sudah cukup berarti.",
          ),
        ]
      : sanitizedLines;

  const handleComplete = useCallback(
    async (questId: number) => {
      try {
        const response = await completeQuestMutation.mutateAsync({ questId, payload: {} });
        toast.success(
          t("quests.toast.success", "Quest selesai! +{xp} XP, +{joy} JOY")
            .replace("{xp}", String(response.reward.xp))
            .replace("{joy}", String(response.reward.joy)),
        );
      } catch (error) {
        console.error(error);
        toast.error(t("quests.toast.error", "Gagal menyelesaikan quest. Coba lagi nanti."));
      }
    },
    [completeQuestMutation, t],
  );

  return (
    <section
      className={`rounded-3xl border border-white/10 bg-[#04112E]/85 p-6 shadow-xl ${className ?? ""}`}
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-white">
            {t("quests.board.title", "Papan Quest")}
          </h2>
          <p className="text-sm text-white/60">
            {t("quests.board.subtitle", "Langkah harian yang disiapkan Aika untuk menjaga keseimbanganmu.")}
          </p>
        </div>
        {wellness && (
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/80">
            <BiSmile className="h-5 w-5 text-[#FFCA40]" />
            <div className="leading-tight">
              <p className="font-semibold">
                {t("quests.streak_days", "{count} hari streak").replace(
                  "{count}",
                  String(wellness.current_streak),
                )}
              </p>
              <p className="text-xs text-white/60">
                Harmony {formatMetric(wellness.harmony_score, 1)}{" "}&bull;{" "}JOY {formatMetric(wellness.joy_balance, 0)}{" "}
                &bull;{" "}CARE {formatMetric(wellness.care_balance, 2)}
              </p>
            </div>
          </div>
        )}
      </div>

      {dailyMessage && (
        <div className="mt-6">
          <QuestDialogueWindow lines={dialogueLines} tone={dailyMessage.tone} />
        </div>
      )}

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {questsLoading && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-white/50 md:col-span-3">
            {t("quests.loading", "Memuat quest harian...")}
          </div>
        )}
        {!questsLoading && quests && quests.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-white/60 md:col-span-3">
            {t(
              "quests.empty",
              "Tidak ada quest hari ini. Coba hubungi konselor jika kamu membutuhkan dukungan tambahan.",
            )}
          </div>
        )}
        {!questsLoading &&
          quests &&
          quests.map((quest) => (
            <QuestCard
              key={quest.id}
              quest={quest}
              isCompleting={completeQuestMutation.isPending}
              onComplete={handleComplete}
              t={t}
            />
          ))}
      </div>
    </section>
  );
}



