"use client";

import { FiArrowLeft, FiArrowRight } from "@/icons";
import ConsentSwitch from "@/components/ui/ConsentSwitch";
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
      <h1 className="text-2xl font-bold text-white">Dukungan & notifikasi</h1>
      <p className="mt-3 text-sm leading-relaxed text-white/70">
        Aika bisa membantu lebih aktif — kalau kamu izinkan. Tanpa izin ini,
        Aika hanya merespons saat kamu mengobrol dulu.
      </p>

      <div className="mt-5 space-y-4 rounded-2xl border border-white/10 bg-white/5 p-4">
        <ConsentSwitch
          checked={choices.consent_proactive_chat}
          onChange={(v) => onToggle("consent_proactive_chat", v)}
          label="Izinkan Aika mengobrol duluan"
          description="Aika bisa mengirim pesan follow-up rencana intervensi, check-in saat tenggat tugas, atau kabar setelah screening. Kamu bisa mematikannya kapan saja."
        />
        <div className="h-px bg-white/10" />
        <ConsentSwitch
          checked={choices.allow_email_checkins}
          onChange={(v) => onToggle("allow_email_checkins", v)}
          label="Email check-in berkala"
          description="Email ringan berisi ringkasan kondisi dan ajakan menulis jurnal. Frekuensinya bisa diatur di Profil."
        />
        <div className="h-px bg-white/10" />
        <ConsentSwitch
          checked={choices.consent_peer_support}
          onChange={(v) => onToggle("consent_peer_support", v)}
          label="Ikut program peer support"
          description="Dibutuhkan sebelum kamu bisa dipasangkan dengan peer supporter sesama mahasiswa atau bergabung ke peer circle yang dimoderasi."
        />
      </div>

      <p className="mt-3 text-[11px] text-white/40">
        Pesan darurat (nomor 112 / 119 / Crisis Centre UGM) selalu tersedia di
        tombol &quot;Bantuan Darurat&quot; — tidak terpengaruh pengaturan ini.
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
          Lihat ringkasan <FiArrowRight aria-hidden />
        </button>
      </div>
    </div>
  );
}
