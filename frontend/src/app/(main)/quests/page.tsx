"use client";

import Link from "next/link";
import QuestBoard from "@/components/quests/QuestBoard";
import { useI18n } from "@/i18n/I18nProvider";
import { FiArrowLeft } from "@/icons";

export default function QuestsPage() {
  const { t } = useI18n();

  return (
    <main className="min-h-screen text-white">
      <div className="mx-auto max-w-5xl px-4 pt-24 pb-12 space-y-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-white/60">
              {t("quests.eyebrow", "Misi UGM-AICare")}
            </p>
            <h1 className="text-3xl font-semibold text-white">
              {t("quests.title", "Quest harianmu")}
            </h1>
            <p className="mt-2 text-sm text-white/60">
              {t(
                "quests.subtitle",
                "Selesaikan quest untuk menjaga keseimbangan harian dan kumpulkan Harmony bersama guild-mu.",
              )}
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-white/70 transition-[color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-[#FFCA40] hover:text-[#FFCA40] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] focus-visible:ring-offset-2 focus-visible:ring-offset-[#001D58]"
          >
            <FiArrowLeft className="h-4 w-4" />
            {t("quests.back_dashboard", "Kembali ke dasbor")}
          </Link>
        </div>

        <QuestBoard />
      </div>
    </main>
  );
}
