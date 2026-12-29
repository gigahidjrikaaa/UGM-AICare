"use client";

import { FiArrowLeft, FiArrowRight, FiShield } from "@/icons";
import ConsentSwitch from "@/components/ui/ConsentSwitch";
import { SanctuaryBadge, SanctuaryButton } from "@/components/ui/SanctuaryPrimitives";
import { SANCTUARY_SURFACES } from "@/lib/designSystem";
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
      <SanctuaryBadge tone="mist" className="mb-3">
        <FiShield className="h-3.5 w-3.5" aria-hidden="true" />
        Opt-in · bisa diubah kapan saja
      </SanctuaryBadge>
      <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
        Privasi &amp; data kamu
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-300">
        Pilih apa yang boleh dilakukan Aika dengan data kamu. Kamu tetap
        anonim — data yang dibagikan selalu dianonimkan dan tidak bisa
        dilacak kembali ke dirimu.
      </p>

      <div className={`mt-5 divide-y divide-white/10 ${SANCTUARY_SURFACES.well} px-4 py-1`}>
        <div className="py-3.5">
          <ConsentSwitch
            checked={choices.consent_ai_memory}
            onChange={(v) => onToggle("consent_ai_memory", v)}
            label="Izinkan Aika mengingat konteks pribadi"
            description="Aika bisa mengingat hal kecil yang kamu bagikan (nama panggilan, preferensi) agar percakapan terasa lebih personal. Data tersimpan terenkripsi."
          />
        </div>
        <div className="py-3.5">
          <ConsentSwitch
            checked={choices.consent_research}
            onChange={(v) => onToggle("consent_research", v)}
            label="Ikut mendukung penelitian pengembangan platform"
            description="Data yang sudah tidak bisa diidentifikasi dipakai untuk mengembangkan layanan kesehatan mental mahasiswa."
          />
        </div>
        <div className="py-3.5">
          <ConsentSwitch
            checked={choices.consent_data_sharing}
            onChange={(v) => onToggle("consent_data_sharing", v)}
            label="Berbagi data anonim dengan tim riset UGM"
            description="Agregat tanpa identitas, hanya untuk evaluasi layanan kesehatan mental di lingkungan UGM."
          />
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-400">
        Semua pilihan di atas bersifat opsional — menolak tidak mengurangi fitur inti Aika.
      </p>

      <div className="mt-6 flex gap-3">
        <SanctuaryButton variant="secondary" size="lg" onClick={onBack}>
          <FiArrowLeft aria-hidden="true" /> Kembali
        </SanctuaryButton>
        <SanctuaryButton variant="primary" size="lg" onClick={onNext} className="flex-1">
          Lanjut <FiArrowRight aria-hidden="true" />
        </SanctuaryButton>
      </div>
    </div>
  );
}
