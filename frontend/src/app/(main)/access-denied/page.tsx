"use client";

import Link from "next/link";
import { FiBookOpen, FiLock, FiMessageCircle } from "react-icons/fi";
import { FOCUS_RING } from "@/components/ui/a11y";
import { useI18n } from "@/i18n/I18nProvider";

export default function AccessDeniedPage() {
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-transparent flex flex-col items-center justify-center text-white px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-8 text-center shadow-xl">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#FFCA40]/15 text-[#FFCA40]">
          <FiLock size={32} aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-bold mb-3">{t("access_denied.title")}</h1>
        <p className="text-base text-white/80 mb-8 leading-relaxed">
          {t("access_denied.description")}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className={`inline-flex items-center justify-center px-6 py-3 bg-[#FFCA40] text-[#001D58] font-semibold rounded-full hover:bg-[#FFCA40]/90 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
          >
            {t("access_denied.go_home")}
          </Link>
          <Link
            href="/aika"
            className={`inline-flex items-center justify-center gap-2 px-6 py-3 bg-white/10 text-white font-semibold rounded-full border border-white/20 hover:bg-white/20 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
          >
            <FiMessageCircle aria-hidden="true" />
            {t("access_denied.talk_aika")}
          </Link>
        </div>
        <div className="mt-5">
          <Link
            href="/resources"
            className={`inline-flex items-center gap-1.5 text-sm text-white/75 hover:text-[#FFCA40] rounded-md px-2 py-1 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${FOCUS_RING}`}
          >
            <FiBookOpen aria-hidden="true" />
            {t("access_denied.view_resources")}
          </Link>
        </div>
      </div>
    </div>
  );
}
