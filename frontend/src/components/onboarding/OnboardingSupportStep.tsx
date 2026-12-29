"use client";

import { FiArrowLeft, FiArrowRight, FiBell } from "@/icons";
import ConsentSwitch from "@/components/ui/ConsentSwitch";
import { SanctuaryBadge, SanctuaryButton } from "@/components/ui/SanctuaryPrimitives";
import { EMERGENCY_DISPATCH, SEJIWA, UGM_CRISIS_CENTER } from "@/lib/crisisContacts";
import { SANCTUARY_SURFACES } from "@/lib/designSystem";
import type { OnboardingChoices } from "./choices";

export default function OnboardingSupportStep({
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
        <FiBell className="h-3.5 w-3.5" aria-hidden="true" />
        Kendali penuh di tanganmu
      </SanctuaryBadge>
      <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
        Dukungan &amp; notifikasi
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-300">
        Aika bisa membantu lebih aktif — kalau kamu izinkan. Tanpa izin ini,
        Aika hanya merespons saat kamu mengobrol dulu.
      </p>

      <div className={`mt-5 divide-y divide-white/10 ${SANCTUARY_SURFACES.well} px-4 py-1`}>
        <div className="py-3.5">
          <ConsentSwitch
            checked={choices.consent_proactive_chat}
            onChange={(v) => onToggle("consent_proactive_chat", v)}
            label="Izinkan Aika mengobrol duluan"
            description="Aika bisa mengirim pesan follow-up rencana intervensi, check-in saat tenggat tugas, atau kabar setelah screening. Kamu bisa mematikannya kapan saja."
          />
        </div>
        <div className="py-3.5">
          <ConsentSwitch
            checked={choices.allow_email_checkins}
            onChange={(v) => onToggle("allow_email_checkins", v)}
            label="Email check-in berkala"
            description="Email ringan berisi ringkasan kondisi dan ajakan menulis jurnal. Frekuensinya bisa diatur di Profil."
          />
        </div>
        <div className="py-3.5">
          <ConsentSwitch
            checked={choices.consent_peer_support}
            onChange={(v) => onToggle("consent_peer_support", v)}
            label="Ikut program peer support"
            description="Dibutuhkan sebelum kamu bisa dipasangkan dengan peer supporter sesama mahasiswa atau bergabung ke peer circle yang dimoderasi."
          />
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-400">
        Pesan darurat ({EMERGENCY_DISPATCH.displayPhone} / {SEJIWA.displayPhone} /{" "}
        {UGM_CRISIS_CENTER.shortLabel}) selalu tersedia di tombol &quot;Bantuan Darurat&quot; —
        tidak terpengaruh pengaturan ini.
      </p>

      <div className="mt-6 flex gap-3">
        <SanctuaryButton variant="secondary" size="lg" onClick={onBack}>
          <FiArrowLeft aria-hidden="true" /> Kembali
        </SanctuaryButton>
        <SanctuaryButton variant="primary" size="lg" onClick={onNext} className="flex-1">
          Lihat ringkasan <FiArrowRight aria-hidden="true" />
        </SanctuaryButton>
      </div>
    </div>
  );
}
