"use client";

import Link from "next/link";
import { FiCheck, FiX, FiArrowLeft, FiCheckCircle, FiUser } from "@/icons";
import {
  SanctuaryAlert,
  SanctuaryBadge,
  SanctuaryButton,
} from "@/components/ui/SanctuaryPrimitives";
import { FOCUS_RING, SANCTUARY_MOTION } from "@/lib/designSystem";
import type { OnboardingChoices } from "./choices";

const CHOICE_LABELS: Array<{
  key: keyof OnboardingChoices;
  label: string;
  detail: string;
}> = [
  {
    key: "consent_ai_memory",
    label: "Aika mengingat konteks pribadi",
    detail: "Percakapan terasa personal, data tersimpan terenkripsi",
  },
  {
    key: "consent_research",
    label: "Dukung penelitian pengembangan platform",
    detail: "Data anonim untuk pengembangan layanan mahasiswa",
  },
  {
    key: "consent_data_sharing",
    label: "Berbagi data anonim dengan tim riset UGM",
    detail: "Agregat tanpa identitas, evaluasi layanan UGM",
  },
  {
    key: "consent_proactive_chat",
    label: "Aika boleh mengobrol duluan",
    detail: "Follow-up rencana, check-in berkala via chat",
  },
  {
    key: "allow_email_checkins",
    label: "Email check-in berkala",
    detail: "Ringkasan kondisi + ajakan jurnal lewat email",
  },
  {
    key: "consent_peer_support",
    label: "Program peer support",
    detail: "Pasangan peer supporter & peer circle termoderasi",
  },
];

export default function OnboardingSummary({
  choices,
  onToggle,
  onFinish,
  onBack,
  isLoading,
}: {
  choices: OnboardingChoices;
  onToggle: (field: keyof OnboardingChoices, value: boolean) => void;
  onFinish: () => void;
  onBack: () => void;
  isLoading: boolean;
}) {
  const activeCount = CHOICE_LABELS.filter(({ key }) => choices[key]).length;

  return (
    <div>
      <SanctuaryBadge tone={activeCount > 0 ? "sage" : "mist"} className="mb-3 tabular-nums">
        <FiCheck className="h-3.5 w-3.5" aria-hidden="true" />
        {activeCount} dari {CHOICE_LABELS.length} aktif
      </SanctuaryBadge>
      <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
        Ringkasan pilihan kamu
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-300">
        Semua pilihan ini bisa diubah kapan saja di{" "}
        <Link
          href="/profile"
          className={`rounded-sm font-medium text-[#FFCA40] underline decoration-[#FFCA40]/40 underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFD770] ${FOCUS_RING}`}
        >
          halaman Profil
        </Link>
        .
      </p>

      <div className="mt-5 space-y-2.5">
        {CHOICE_LABELS.map(({ key, label, detail }) => {
          const on = choices[key];
          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggle(key, !on)}
              aria-pressed={on}
              className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left ${SANCTUARY_MOTION.control} active:scale-[0.98] ${FOCUS_RING} ${
                on
                  ? "border-[#6EC4A7]/35 bg-[#6EC4A7]/10 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#6EC4A7]/55"
                  : "border-white/10 bg-[#021029]/70 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25"
              }`}
            >
              <span className="min-w-0">
                <span className="block text-xs font-medium text-[#F8FAFC]">{label}</span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-400">
                  {detail}
                </span>
              </span>
              <span
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${SANCTUARY_MOTION.control} ${
                  on
                    ? "bg-[#6EC4A7] text-[#000B1F]"
                    : "border border-white/10 bg-[#071A42]/80 text-slate-400"
                }`}
              >
                {on ? <FiCheck className="h-4 w-4" aria-hidden="true" /> : <FiX className="h-4 w-4" aria-hidden="true" />}
              </span>
            </button>
          );
        })}
      </div>

      <SanctuaryAlert tone="mist" className="mt-4">
        <FiUser className="mt-0.5 h-4 w-4 shrink-0 text-[#8BB8E8]" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-[#CFE2F7]">
          Satu ketukan pada kartu untuk mengubah pilihan sebelum selesai.
        </p>
      </SanctuaryAlert>

      <div className="mt-6 flex gap-3">
        <SanctuaryButton
          variant="secondary"
          size="lg"
          onClick={onBack}
          disabled={isLoading}
        >
          <FiArrowLeft aria-hidden="true" /> Kembali
        </SanctuaryButton>
        <SanctuaryButton
          variant="primary"
          size="lg"
          onClick={onFinish}
          disabled={isLoading}
          className="flex-1"
        >
          <FiCheckCircle aria-hidden="true" />
          {isLoading ? "Menyimpan..." : "Selesai & mulai pakai Aika"}
        </SanctuaryButton>
      </div>
    </div>
  );
}
