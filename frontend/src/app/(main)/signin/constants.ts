import type React from "react";
import {
  FiAlertTriangle,
  FiInfo,
  FiMessageSquare,
  FiShield,
  FiTrash2,
  FiUsers,
} from "@/icons";

export interface MentalHealthTip {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  message: string;
}

export const MENTAL_HEALTH_TIPS: MentalHealthTip[] = [
  {
    icon: FiMessageSquare,
    title: "Apa yang Aika lakukan",
    message: "Aika membantu kamu merapikan apa yang ada di pikiranmu dan memilih satu langkah praktis berikutnya.",
  },
  {
    icon: FiShield,
    title: "Privasi",
    message: "Percakapan terenkripsi saat dikirim. Membagikan apa pun ke konselor bersifat opt-in.",
  },
  {
    icon: FiUsers,
    title: "Jembatan ke layanan kampus",
    message: "Saat kamu ingin dukungan profesional, Aika membantumu menjangkau layanan UGM (GMC/HPU).",
  },
  {
    icon: FiAlertTriangle,
    title: "Saat krisis",
    message: "Hubungi 112 atau SEJIWA (119) segera. Aika bisa menampilkan sumber daya krisis, tetapi bukan penanganan darurat.",
  },
  {
    icon: FiTrash2,
    title: "Datamu",
    message: "Kamu mengatur apa yang dibagikan, dan bisa meminta penghapusan datamu.",
  },
  {
    icon: FiInfo,
    title: "Yang bukan Aika",
    message: "Langkah awal, bukan pengganti perawatan profesional atau darurat.",
  },
];

export const SIGNIN_TRUST_STATS = [
  { label: "Ketersediaan", value: "Kapan saja" },
  { label: "Nomor krisis", value: "112 · 119" },
  { label: "Berbagi data", value: "Hanya dengan izin" },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateSignInCredentials(email: string, password: string): string | null {
  if (!email || !password) {
    return "Mohon isi semua kolom.";
  }
  if (!EMAIL_REGEX.test(email)) {
    return "Masukkan alamat email yang valid.";
  }
  if (password.length < 8) {
    return "Kata sandi minimal 8 karakter.";
  }
  return null;
}
