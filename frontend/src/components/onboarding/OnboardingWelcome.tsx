"use client";

import Link from "next/link";
import { FiArrowRight, FiAlertTriangle, FiPhone, FiFileText, FiShield } from "@/icons";
import { SanctuaryAlert, SanctuaryButton } from "@/components/ui/SanctuaryPrimitives";
import { CRISIS_HOTLINE_LIST } from "@/lib/crisisContacts";
import { FOCUS_RING, SANCTUARY_MOTION } from "@/lib/designSystem";

export default function OnboardingWelcome({ onNext }: { onNext: () => void }) {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
        Selamat datang di UGM-AICare
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-300">
        Sebelum mulai, mari atur preferensi privasi dan dukungan kamu. Semua pilihan
        bisa diubah kapan saja lewat halaman Profil — dan semuanya boleh
        dimatikan: fitur inti tetap berjalan tanpa izin tambahan.
      </p>

      <div className="mt-5 space-y-3">
        <SanctuaryAlert tone="mist">
          <FiShield className="mt-0.5 shrink-0 text-[#8BB8E8]" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-[#EFE6D5]">
            Aika adalah pendamping kesehatan mental berbasis AI —{" "}
            <span className="font-medium text-white">bukan pengganti psikolog atau layanan medis</span>.
            Untuk kondisi darurat, gunakan nomor di bawah atau datang langsung ke layanan konseling UGM.
          </p>
        </SanctuaryAlert>

        <div className="rounded-xl border border-[#E88D72]/35 bg-[#E88D72]/10 p-3.5">
          <div className="flex items-center gap-2">
            <FiAlertTriangle className="h-4 w-4 shrink-0 text-[#E88D72]" aria-hidden="true" />
            <p className="text-xs font-semibold text-[#F7C6B6]">
              Nomor darurat — selalu aktif
            </p>
          </div>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {CRISIS_HOTLINE_LIST.map((contact) => (
              <a
                key={contact.id}
                href={contact.telHref}
                className={`flex min-h-12 items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#021029]/85 p-2.5 ${SANCTUARY_MOTION.control} ${SANCTUARY_MOTION.hoverLift} active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E88D72]/50 ${FOCUS_RING}`}
              >
                <span className="min-w-0">
                  <span className="block truncate text-xs font-medium text-[#F8FAFC]">
                    {contact.title}
                  </span>
                  <span className="block truncate text-[11px] text-slate-400">
                    {contact.descriptionId}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-[#FFCA40] tabular-nums">
                  <FiPhone className="h-3.5 w-3.5" aria-hidden="true" />
                  {contact.displayPhone}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
        <Link
          href="/terms"
          target="_blank"
          className={`inline-flex items-center gap-1.5 rounded-sm ${SANCTUARY_MOTION.control} [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFCA40] ${FOCUS_RING}`}
        >
          <FiFileText className="h-3.5 w-3.5" aria-hidden="true" />
          Syarat &amp; Ketentuan
        </Link>
        <Link
          href="/about/privacy"
          target="_blank"
          className={`inline-flex items-center gap-1.5 rounded-sm ${SANCTUARY_MOTION.control} [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFCA40] ${FOCUS_RING}`}
        >
          <FiShield className="h-3.5 w-3.5" aria-hidden="true" />
          Kebijakan Privasi
        </Link>
      </p>

      <SanctuaryButton
        variant="primary"
        size="lg"
        onClick={onNext}
        className="mt-6 w-full"
      >
        Lanjut atur privasi <FiArrowRight aria-hidden="true" />
      </SanctuaryButton>
    </div>
  );
}
