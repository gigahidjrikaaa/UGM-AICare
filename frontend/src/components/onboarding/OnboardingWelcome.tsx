"use client";

import Link from "next/link";
import { FiArrowRight, FiAlertTriangle, FiPhone, FiFileText, FiShield } from "@/icons";

// Mirrors backend/app/core/crisis_resources.py — keep in sync.
const CRISIS_RESOURCES = [
  {
    title: "SEJIWA 119 tekan 8",
    description: "Layanan konseling telepon Kemenkes",
    phone: "119 ext. 8",
    tel: "119",
  },
  {
    title: "112 Pusat Panggilan Darurat",
    description: "Nomor darurat nasional",
    phone: "112",
    tel: "112",
  },
  {
    title: "Crisis Centre UGM",
    description: "Layanan krisis khusus mahasiswa UGM",
    phone: "0851-0111-0800",
    tel: "+6285101110800",
  },
  {
    title: "119 Gawat Darurat Medis",
    description: "Ambulans & pertolongan medis",
    phone: "119",
    tel: "119",
  },
];

export default function OnboardingWelcome({ onNext }: { onNext: () => void }) {
  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Selamat datang di UGM-AICare</h1>
      <p className="mt-3 text-sm leading-relaxed text-white/70">
        Sebelum mulai, mari atur preferensi privasi dan dukungan kamu. Semua pilihan
        bisa diubah kapan saja lewat halaman Profil — dan semuanya boleh
        dimatikan: fitur inti tetap berjalan tanpa izin tambahan.
      </p>

      <div className="mt-5 space-y-3">
        <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
          <FiShield className="mt-0.5 shrink-0 text-[#FFCA40]" aria-hidden />
          <p className="text-xs leading-relaxed text-white/70">
            Aika adalah pendamping kesehatan mental berbasis AI —{" "}
            <span className="text-white/90">bukan pengganti psikolog atau layanan medis</span>.
            Untuk kondisi darurat, gunakan nomor di bawah atau datang langsung ke layanan konseling UGM.
          </p>
        </div>
        <div className="rounded-xl border border-red-400/30 bg-red-500/10 p-3">
          <div className="flex items-center gap-2">
            <FiAlertTriangle className="text-red-300" aria-hidden />
            <p className="text-xs font-semibold text-red-300">Nomor darurat — selalu aktif</p>
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {CRISIS_RESOURCES.map((r) => (
              <a
                key={r.title}
                href={`tel:${r.tel}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#001D58]/60 p-2 transition-colors hover:border-[#FFCA40]/50"
              >
                <span>
                  <span className="block text-xs font-medium text-white">{r.title}</span>
                  <span className="block text-[10px] text-white/50">{r.description}</span>
                </span>
                <span className="flex items-center gap-1 text-xs font-semibold text-[#FFCA40]">
                  <FiPhone aria-hidden />
                  {r.phone}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/50">
        <Link href="/terms" target="_blank" className="inline-flex items-center gap-1 hover:text-[#FFCA40]">
          <FiFileText aria-hidden /> Syarat & Ketentuan
        </Link>
        <Link href="/about/privacy" target="_blank" className="inline-flex items-center gap-1 hover:text-[#FFCA40]">
          <FiShield aria-hidden /> Kebijakan Privasi
        </Link>
      </p>

      <button
        onClick={onNext}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#FFCA40] px-6 py-3 text-sm font-semibold text-[#001D58] transition-colors hover:bg-[#ffd45c]"
      >
        Lanjut atur privasi <FiArrowRight aria-hidden />
      </button>
    </div>
  );
}
