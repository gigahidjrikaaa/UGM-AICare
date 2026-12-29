"use client";

import { BiSmile, FiClock, FiTrendingUp } from "@/icons";
import { useTodayQuests, useWellnessState } from "@/hooks/useQuests";
import { useI18n } from "@/i18n/I18nProvider";
import type { QuestInstance } from "@/types/quests";
import { cn } from "@/lib/utils";

interface QuestHudProps {
  className?: string;
}

function getActiveQuestSummary(quests: QuestInstance[] | undefined) {
  if (!quests) {
    return { activeCount: 0, nextQuest: undefined };
  }
  const active = quests.filter((quest) => quest.status === "active");
  return { activeCount: active.length, nextQuest: active[0] };
}

const formatMetric = (value: number | null | undefined, digits: number) =>
  (typeof value === "number" ? value : 0).toFixed(digits);

/**
 * Compact Sanctuary progress strip summarizing Harmony, JOY, CARE, and active quests.
 */
export default function QuestHud({ className }: QuestHudProps) {
  const { t } = useI18n();
  const { data: wellness, isLoading: wellnessLoading } = useWellnessState();
  const { data: quests, isLoading: questsLoading } = useTodayQuests();

  if (wellnessLoading || questsLoading) {
    return (
      <div
        role="status"
        className={cn(
          "mx-4 mb-4 rounded-2xl border border-white/10 bg-[#04112E]/90 p-4 text-sm text-slate-400",
          className,
        )}
      >
        <div className="animate-pulse motion-reduce:animate-none">
          {t("quests.hud.loading", "Loading quest progress...")}
        </div>
      </div>
    );
  }

  if (!wellness) {
    return null;
  }

  const { activeCount, nextQuest } = getActiveQuestSummary(quests);
  const nextQuestName = nextQuest?.template.name;
  const waitingLabel =
    activeCount === 1
      ? t("quests.hud.waiting_one", "{count} quest waiting")
      : t("quests.hud.waiting_many", "{count} quests waiting");

  return (
    <div
      className={cn(
        "mx-4 mb-4 flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#04112E]/90 p-4 text-sm text-slate-200 md:flex-row md:items-center md:justify-between",
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#6EC4A7]/12 text-[#6EC4A7]">
          <BiSmile className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-medium text-slate-400">
            {t("quests.hud.label", "Harmony tracker")}
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-300">
            <span>
              {t("quests.hud.streak", "Streak")}{" "}
              <span className="font-semibold tabular-nums text-[#F8FAFC]">
                {t("quests.streak_days", "{count} day streak").replace(
                  "{count}",
                  String(wellness.current_streak),
                )}
              </span>
            </span>
            <span className="text-white/20" aria-hidden="true">
              &bull;
            </span>
            <span
              className="cursor-help"
              title={t(
                "quests.hud.harmony_tip",
                "Harmony: emotional balance and daily progress built through steady check-ins.",
              )}
            >
              <span className="font-semibold tabular-nums text-[#6EC4A7]">
                {formatMetric(wellness.harmony_score, 1)}
              </span>{" "}
              <span className="text-xs text-slate-400">Harmony</span>
            </span>
            <span className="text-white/20" aria-hidden="true">
              &bull;
            </span>
            <span
              className="cursor-help"
              title={t(
                "quests.hud.joy_tip",
                "JOY: positive energy collected from completed quests and grounding moments.",
              )}
            >
              <span className="font-semibold tabular-nums text-[#FFCA40]">
                {formatMetric(wellness.joy_balance, 0)}
              </span>{" "}
              <span className="text-xs text-slate-400">JOY</span>
            </span>
            <span className="text-white/20" aria-hidden="true">
              &bull;
            </span>
            <span
              className="cursor-help"
              title={t(
                "quests.hud.care_tip",
                "CARE: support reserve available during Compassion Mode and peer activities.",
              )}
            >
              <span className="font-semibold tabular-nums text-[#8BB8E8]">
                {formatMetric(wellness.care_balance, 2)}
              </span>{" "}
              <span className="text-xs text-slate-400">CARE</span>
            </span>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#021029]/75 px-2.5 py-1.5 text-xs tabular-nums text-slate-300">
          <FiTrendingUp className="h-3.5 w-3.5 text-[#FFCA40]" aria-hidden="true" />
          {t("quests.hud.longest", "Longest streak {count}d").replace(
            "{count}",
            String(wellness.longest_streak),
          )}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#021029]/75 px-2.5 py-1.5 text-xs tabular-nums text-slate-300">
          <FiClock className="h-3.5 w-3.5 text-[#8BB8E8]" aria-hidden="true" />
          {activeCount > 0
            ? `${waitingLabel.replace("{count}", String(activeCount))}${nextQuestName ? ` · ${nextQuestName}` : ""}`
            : t("quests.hud.none_active", "No active quests")}
        </span>
      </div>
    </div>
  );
}
