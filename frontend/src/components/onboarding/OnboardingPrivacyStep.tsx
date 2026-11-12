"use client";

import { FiArrowLeft, FiArrowRight } from "@/icons";
import ConsentSwitch from "@/components/ui/ConsentSwitch";
import type { OnboardingChoices } from "./choices";

export default function OnboardingPrivacyStep({
  choices,
  onToggle,
  onNext,
  onBack,
}: {
  choices: OnboardingChoices;
  onToggle: (field: keyof OnboardingChoices, value: boolean) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Privasi & data kamu</h1>
      <p className="mt-3 text-sm leading-relaxed text-white/70">
        Pilih apa yang boleh dilakukan Aika dengan data kamu. Kamu tetap
        anonim — data yang dibagikan selalu dianonimkan dan tidak bisa
        dilacak kembali ke dirimu.
      </p>

      <div className="mt-5 space-y-4 rounded-2xl border border-white/10 bg-white/5 p-4">
        <ConsentSwitch
          checked={choices.consent_ai_memory}
          onChange={(v) => onToggle("consent_ai_memory", v)}
          label="Izinkan Aika mengingat konteks pribadi"
          description="Aika bisa mengingat hal kecil yang kamu bagikan (nama panggilan, preferensi) agar percakapan terasa lebih personal. Data tersimpan terenkripsi."
        />
        <div className="h-px bg-white/10" />
        <ConsentSwitch
          checked={choices.consent_research}
          onChange={(v) => onToggle("consent_research", v)}
          label="Ikut mendukung penelitian pengembangan platform"
          description="Data yang sudah tidak bisa diidentifikasi dipakai untuk mengembangkan layanan kesehatan mental mahasiswa."
        />
        <div className="h-px bg-white/10" />
        <ConsentSwitch
          checked={choices.consent_data_sharing}
          onChange={(v) => onToggle("consent_data_sharing", v)}
          label="Berbagi data anonim dengan tim riset UGM"
          description="Agregat tanpa identitas, hanya untuk evaluasi layanan kesehatan mental di lingkungan UGM."
        />
      </div>

      <p className="mt-3 text-[11px] text-white/40">
        Semua pilihan di atas bersifat opsional — menolak tidak mengurangi fitur inti Aika.
      </p>

      <div className="mt-6 flex gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-medium text-white/80 transition-colors hover:bg-white/10"
        >
          <FiArrowLeft aria-hidden /> Kembali
        </button>
        <button
          onClick={onNext}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#FFCA40] px-6 py-3 text-sm font-semibold text-[#001D58] transition-colors hover:bg-[#ffd45c]"
        >
          Lanjut <FiArrowRight aria-hidden />
        </button>
      </div>
    </div>
  );
}
