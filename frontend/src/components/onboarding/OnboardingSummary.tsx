"use client";

import Link from "next/link";
import { FiCheck, FiX, FiArrowLeft, FiCheckCircle, FiUser } from "@/icons";
import type { OnboardingChoices } from "./choices";

const CHOICE_LABELS: Array<{
  key: keyof Omit<OnboardingChoices, never>;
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
  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Ringkasan pilihan kamu</h1>
      <p className="mt-3 text-sm leading-relaxed text-white/70">
        Semua pilihan ini bisa diubah kapan saja di{" "}
        <Link href="/profile" className="text-[#FFCA40] hover:underline">
          halaman Profil
        </Link>
        .
      </p>

      <div className="mt-5 space-y-3">
        {CHOICE_LABELS.map(({ key, label, detail }) => {
          const on = choices[key];
          return (
            <button
              key={key}
              onClick={() => onToggle(key, !on)}
              aria-pressed={on}
              className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                on
                  ? "border-[#FFCA40]/40 bg-[#FFCA40]/10"
                  : "border-white/10 bg-white/5 hover:border-white/25"
              }`}
            >
              <span>
                <span className="block text-xs font-medium text-white">{label}</span>
                <span className="mt-0.5 block text-[10px] leading-relaxed text-white/40">{detail}</span>
              </span>
              <span
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  on ? "bg-[#FFCA40] text-[#001D58]" : "bg-white/10 text-white/40"
                }`}
              >
                {on ? <FiCheck aria-hidden /> : <FiX aria-hidden />}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 p-3">
        <FiUser className="mt-0.5 shrink-0 text-[#FFCA40]" aria-hidden />
        <p className="text-[11px] leading-relaxed text-white/50">
          Satu ketukan pada kartu untuk mengubah pilihan sebelum selesai.
        </p>
      </div>

      <div className="mt-6 flex gap-3">
        <button
          onClick={onBack}
          disabled={isLoading}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 disabled:opacity-50"
        >
          <FiArrowLeft aria-hidden /> Kembali
        </button>
        <button
          onClick={onFinish}
          disabled={isLoading}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#FFCA40] px-6 py-3 text-sm font-semibold text-[#001D58] transition-colors hover:bg-[#ffd45c] disabled:bg-[#FFCA40]/50"
        >
          <FiCheckCircle aria-hidden />
          {isLoading ? "Menyimpan..." : "Selesai & mulai pakai Aika"}
        </button>
      </div>
    </div>
  );
}
