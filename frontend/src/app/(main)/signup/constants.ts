import type React from "react";
import {
  FiAlertTriangle,
  FiInfo,
  FiMessageSquare,
  FiShield,
  FiTrash2,
  FiUsers,
} from "@/icons";

export interface SignupFormData {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  university: string;
  major: string;
  yearOfStudy: string;
  city: string;
  phone: string;
  allowEmailCheckins: boolean;
  agreeToTerms: boolean;
}

export const INITIAL_SIGNUP_FORM: SignupFormData = {
  email: "",
  password: "",
  confirmPassword: "",
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  gender: "",
  university: "",
  major: "",
  yearOfStudy: "",
  city: "",
  phone: "",
  allowEmailCheckins: true,
  agreeToTerms: false,
};

export interface PlatformFact {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  message: string;
}

export const PLATFORM_FACTS: PlatformFact[] = [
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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;

type TranslateFn = (key: string, fallback?: string) => string;

const defaultTranslate: TranslateFn = (_key, fallback) => fallback ?? _key;

export function validateSignupStep(
  step: number,
  formData: SignupFormData,
  t: TranslateFn = defaultTranslate,
): string | null {
  switch (step) {
    case 1:
      if (!EMAIL_REGEX.test(formData.email)) {
        return t("signup.validation.email", "Mohon masukkan alamat email yang valid.");
      }
      if (formData.password.length < 8) {
        return t("signup.validation.password_min", "Kata sandi minimal 8 karakter.");
      }
      if (!PASSWORD_REGEX.test(formData.password)) {
        return t(
          "signup.validation.password_strength",
          "Kata sandi harus mengandung huruf besar, huruf kecil, angka, dan karakter khusus.",
        );
      }
      if (formData.password !== formData.confirmPassword) {
        return t("signup.validation.password_match", "Kata sandi tidak cocok.");
      }
      return null;
    case 2:
      if (!formData.firstName || !formData.lastName) {
        return t("signup.validation.name_required", "Mohon isi nama depan dan nama belakang.");
      }
      return null;
    case 4:
      if (!formData.agreeToTerms) {
        return t(
          "signup.validation.terms_required",
          "Mohon setujui Ketentuan Layanan dan Kebijakan Privasi.",
        );
      }
      return null;
    default:
      return null;
  }
}
