"use client";

import { useState } from "react";
import { motion } from "framer-motion";

import { AuthUgmGoogleButton } from "@/components/auth/AuthUgmGoogleButton";
import {
  AUTH_ICON_LEFT,
  AUTH_INPUT_ICON_BOTH,
  AUTH_INPUT_ICON_LEFT,
  AUTH_LABEL_CLASS,
  AUTH_PRIMARY_BTN,
  AUTH_TOGGLE_BTN,
} from "@/components/auth/authStyles";
import { evaluatePasswordRules } from "@/app/(main)/signup/constants";
import { useI18n } from "@/i18n/I18nProvider";
import {
  FiArrowRight,
  FiCheckCircle,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
} from "@/icons";

interface SignupStep1Props {
  formData: {
    email: string;
    password: string;
    confirmPassword: string;
  };
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onNext: () => void;
}

export default function SignupStep1({
  formData,
  onChange,
  onNext,
}: SignupStep1Props) {
  const { t } = useI18n();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const rules = evaluatePasswordRules(formData.password);

  const ruleItems = [
    {
      key: "length",
      met: rules.hasMinLength,
      label: t("auth.signup.pw_rule.length", "Min. 8 karakter"),
    },
    {
      key: "case",
      met: rules.hasUpperAndLower,
      label: t("auth.signup.pw_rule.case", "Huruf besar & kecil"),
    },
    {
      key: "number",
      met: rules.hasNumber,
      label: t("auth.signup.pw_rule.number", "Angka (0–9)"),
    },
    {
      key: "special",
      met: rules.hasSpecial,
      label: t("auth.signup.pw_rule.special", "Simbol (@$!%*?&)"),
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNext();
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 14 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -14 }}
      transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
    >
      <div className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          {t("auth.signup.step1.title", "Buat akun kamu")}
        </h1>
        <p className="mt-1 text-sm text-white/65">
          {t(
            "auth.signup.step1.subtitle",
            "Mulai dengan email dan kata sandi kuat, atau gunakan Google UGM di atas.",
          )}
        </p>
      </div>

      <AuthUgmGoogleButton />

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="whitespace-nowrap text-xs text-white/50">
          {t("auth.signup.or_email", "atau daftar dengan email")}
        </span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className={AUTH_LABEL_CLASS}>
            {t("auth.signup.step1.email_label", "Alamat email")} *
          </label>
          <div className="group relative">
            <FiMail className={AUTH_ICON_LEFT} aria-hidden="true" />
            <input
              type="email"
              id="email"
              name="email"
              autoComplete="email"
              value={formData.email}
              onChange={onChange}
              required
              className={AUTH_INPUT_ICON_LEFT}
              placeholder={t(
                "auth.signup.step1.email_placeholder",
                "nama@email.com",
              )}
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className={AUTH_LABEL_CLASS}>
            {t("auth.signup.step1.password_label", "Kata sandi")} *
          </label>
          <div className="group relative">
            <FiLock className={AUTH_ICON_LEFT} aria-hidden="true" />
            <input
              type={showPassword ? "text" : "password"}
              id="password"
              name="password"
              autoComplete="new-password"
              value={formData.password}
              onChange={onChange}
              required
              className={AUTH_INPUT_ICON_BOTH}
              placeholder={t(
                "auth.signup.step1.password_placeholder",
                "Buat kata sandi yang kuat",
              )}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword
                  ? t("auth.signin.hide_password", "Sembunyikan kata sandi")
                  : t("auth.signin.show_password", "Tampilkan kata sandi")
              }
              aria-pressed={showPassword}
              className={AUTH_TOGGLE_BTN}
            >
              {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
            </button>
          </div>

          <ul
            aria-live="polite"
            className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5"
          >
            {ruleItems.map((rule) => (
              <li
                key={rule.key}
                className={`flex items-center gap-1.5 text-[11px] transition-colors duration-200 ${
                  rule.met ? "text-emerald-300" : "text-white/45"
                }`}
              >
                <FiCheckCircle
                  className={`h-3 w-3 shrink-0 transition-opacity duration-200 ${
                    rule.met ? "opacity-100" : "opacity-45"
                  }`}
                  aria-hidden="true"
                />
                <span>{rule.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <label htmlFor="confirmPassword" className={AUTH_LABEL_CLASS}>
            {t("auth.signup.step1.confirm_label", "Konfirmasi kata sandi")} *
          </label>
          <div className="group relative">
            <FiLock className={AUTH_ICON_LEFT} aria-hidden="true" />
            <input
              type={showConfirmPassword ? "text" : "password"}
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              value={formData.confirmPassword}
              onChange={onChange}
              required
              className={AUTH_INPUT_ICON_BOTH}
              placeholder={t(
                "auth.signup.step1.confirm_placeholder",
                "Ulangi kata sandi kamu",
              )}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? t(
                      "auth.signup.step1.hide_confirm",
                      "Sembunyikan konfirmasi kata sandi",
                    )
                  : t(
                      "auth.signup.step1.show_confirm",
                      "Tampilkan konfirmasi kata sandi",
                    )
              }
              aria-pressed={showConfirmPassword}
              className={AUTH_TOGGLE_BTN}
            >
              {showConfirmPassword ? (
                <FiEyeOff size={16} />
              ) : (
                <FiEye size={16} />
              )}
            </button>
          </div>
        </div>

        <button type="submit" className={`${AUTH_PRIMARY_BTN} mt-2 w-full`}>
          <span>{t("auth.signup.nav.next", "Lanjut")}</span>
          <FiArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </motion.div>
  );
}
