"use client";

import Link from "next/link";
import { motion } from "framer-motion";

import {
  AUTH_ICON_LEFT,
  AUTH_INPUT_ICON_LEFT,
  AUTH_LABEL_CLASS,
  AUTH_PRIMARY_BTN,
  AUTH_SECONDARY_BTN,
} from "@/components/auth/authStyles";
import { FOCUS_RING } from "@/components/ui/a11y";
import { useI18n } from "@/i18n/I18nProvider";
import { FiArrowLeft, FiCheck, FiPhone } from "@/icons";

interface SignupStep4Props {
  formData: {
    phone: string;
    allowEmailCheckins: boolean;
    agreeToTerms: boolean;
  };
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  onBack: () => void;
  isLoading: boolean;
}

export default function SignupStep4({
  formData,
  onChange,
  onSubmit,
  onBack,
  isLoading,
}: SignupStep4Props) {
  const { t } = useI18n();

  return (
    <motion.div
      initial={{ opacity: 0, x: 14 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -14 }}
      transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
    >
      <div className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          {t("auth.signup.step4.title", "Hampir selesai")}
        </h1>
        <p className="mt-1 text-sm text-white/65">
          {t(
            "auth.signup.step4.subtitle",
            "Tinjau preferensimu dan konfirmasi komitmen privasi kami.",
          )}
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="phone" className={AUTH_LABEL_CLASS}>
            {t("auth.signup.step4.phone", "Nomor telepon")}{" "}
            <span className="font-normal text-white/45">
              ({t("auth.signup.step4.optional", "Opsional")})
            </span>
          </label>
          <div className="group relative">
            <FiPhone className={AUTH_ICON_LEFT} aria-hidden="true" />
            <input
              type="tel"
              id="phone"
              name="phone"
              autoComplete="tel"
              value={formData.phone}
              onChange={onChange}
              className={AUTH_INPUT_ICON_LEFT}
              placeholder={t(
                "auth.signup.step4.phone_placeholder",
                "+62 812 3456 7890",
              )}
            />
          </div>
          <p className="mt-1.5 text-xs text-white/50">
            {t(
              "auth.signup.step4.phone_hint",
              "Hanya digunakan untuk kontak darurat dan pemberitahuan akun penting.",
            )}
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/10 bg-[#071A42]/65 p-4">
          <p className="text-xs font-medium tracking-wide text-white/75">
            {t("auth.signup.step4.prefs_heading", "Preferensi komunikasi")}
          </p>
          <label
            htmlFor="allowEmailCheckins"
            className="flex cursor-pointer items-start gap-3"
          >
            <input
              type="checkbox"
              id="allowEmailCheckins"
              name="allowEmailCheckins"
              checked={formData.allowEmailCheckins}
              onChange={onChange}
              className={`mt-0.5 h-4 w-4 shrink-0 rounded accent-[#FFCA40] ${FOCUS_RING}`}
            />
            <span className="text-sm text-white/85">
              <span className="block font-medium text-white">
                {t("auth.signup.step4.email_checkins_title", "Check-in via email")}
              </span>
              <span className="mt-0.5 block text-xs leading-relaxed text-white/55">
                {t(
                  "auth.signup.step4.email_checkins_desc",
                  "Terima check-in ringan, panduan refleksi, dan catatan pendukung secara berkala lewat email.",
                )}
              </span>
            </span>
          </label>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#071A42]/65 p-4">
          <label
            htmlFor="agreeToTerms"
            className="flex cursor-pointer items-start gap-3 text-sm text-white/80"
          >
            <input
              type="checkbox"
              id="agreeToTerms"
              name="agreeToTerms"
              checked={formData.agreeToTerms}
              onChange={onChange}
              required
              className={`mt-0.5 h-4 w-4 shrink-0 rounded accent-[#FFCA40] ${FOCUS_RING}`}
            />
            <span className="text-xs leading-relaxed sm:text-sm">
              {t("auth.signup.step4.terms_prefix", "Saya menyetujui")}{" "}
              <Link
                href="/terms"
                className={`rounded-sm font-medium text-[#FFCA40] underline decoration-[#FFCA40]/40 underline-offset-2 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFD55C] ${FOCUS_RING}`}
              >
                {t("auth.signup.step4.terms_link", "Ketentuan Layanan")}
              </Link>{" "}
              {t("auth.signup.step4.terms_and", "dan")}{" "}
              <Link
                href="/privacy"
                className={`rounded-sm font-medium text-[#FFCA40] underline decoration-[#FFCA40]/40 underline-offset-2 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFD55C] ${FOCUS_RING}`}
              >
                {t("auth.signup.step4.privacy_link", "Kebijakan Privasi")}
              </Link>{" "}
              *
            </span>
          </label>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onBack}
            disabled={isLoading}
            className={`${AUTH_SECONDARY_BTN} flex-1`}
          >
            <FiArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t("auth.signup.nav.back", "Kembali")}</span>
          </button>
          <button
            type="submit"
            disabled={isLoading || !formData.agreeToTerms}
            className={`${AUTH_PRIMARY_BTN} flex-1`}
          >
            {isLoading ? (
              <>
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-[#001D58]/30 border-t-[#001D58]"
                  aria-hidden="true"
                />
                <span>{t("auth.signup.step4.creating", "Membuat akun...")}</span>
              </>
            ) : (
              <>
                <FiCheck className="h-4 w-4" aria-hidden="true" />
                <span>{t("auth.signup.step4.submit", "Buat Akun")}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
