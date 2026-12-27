"use client";

import { motion } from "framer-motion";

import {
  AUTH_ICON_LEFT,
  AUTH_INPUT_CLASS,
  AUTH_INPUT_ICON_LEFT,
  AUTH_LABEL_CLASS,
  AUTH_OPTION_CLASS,
  AUTH_PRIMARY_BTN,
  AUTH_SECONDARY_BTN,
  AUTH_SELECT_CLASS,
} from "@/components/auth/authStyles";
import { useI18n } from "@/i18n/I18nProvider";
import { FiArrowLeft, FiArrowRight, FiCalendar, FiUser } from "@/icons";

interface SignupStep2Props {
  formData: {
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    gender: string;
  };
  onChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => void;
  onNext: () => void;
  onBack: () => void;
}

export default function SignupStep2({
  formData,
  onChange,
  onNext,
  onBack,
}: SignupStep2Props) {
  const { t } = useI18n();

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
          {t("auth.signup.step2.title", "Kenalan sebentar")}
        </h1>
        <p className="mt-1 text-sm text-white/65">
          {t(
            "auth.signup.step2.subtitle",
            "Supaya Aika bisa menyapamu dengan lebih nyaman.",
          )}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="firstName" className={AUTH_LABEL_CLASS}>
              {t("auth.signup.step2.first_name", "Nama depan")} *
            </label>
            <div className="group relative">
              <FiUser className={AUTH_ICON_LEFT} aria-hidden="true" />
              <input
                type="text"
                id="firstName"
                name="firstName"
                autoComplete="given-name"
                value={formData.firstName}
                onChange={onChange}
                required
                className={AUTH_INPUT_ICON_LEFT}
                placeholder={t(
                  "auth.signup.step2.first_name_placeholder",
                  "Nama depan kamu",
                )}
              />
            </div>
          </div>

          <div>
            <label htmlFor="lastName" className={AUTH_LABEL_CLASS}>
              {t("auth.signup.step2.last_name", "Nama belakang")} *
            </label>
            <input
              type="text"
              id="lastName"
              name="lastName"
              autoComplete="family-name"
              value={formData.lastName}
              onChange={onChange}
              required
              className={AUTH_INPUT_CLASS}
              placeholder={t(
                "auth.signup.step2.last_name_placeholder",
                "Nama belakang kamu",
              )}
            />
          </div>
        </div>

        <div>
          <label htmlFor="dateOfBirth" className={AUTH_LABEL_CLASS}>
            {t("auth.signup.step2.dob", "Tanggal lahir")}
          </label>
          <div className="group relative">
            <FiCalendar className={AUTH_ICON_LEFT} aria-hidden="true" />
            <input
              type="date"
              id="dateOfBirth"
              name="dateOfBirth"
              autoComplete="bday"
              value={formData.dateOfBirth}
              onChange={onChange}
              className={`${AUTH_INPUT_ICON_LEFT} [color-scheme:dark]`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="gender" className={AUTH_LABEL_CLASS}>
            {t("auth.signup.step2.gender", "Jenis kelamin")}
          </label>
          <select
            id="gender"
            name="gender"
            value={formData.gender}
            onChange={onChange}
            className={AUTH_SELECT_CLASS}
          >
            <option value="" className={AUTH_OPTION_CLASS}>
              {t("auth.signup.step2.gender_placeholder", "Pilih jenis kelamin")}
            </option>
            <option value="male" className={AUTH_OPTION_CLASS}>
              {t("auth.signup.step2.gender_male", "Laki-laki")}
            </option>
            <option value="female" className={AUTH_OPTION_CLASS}>
              {t("auth.signup.step2.gender_female", "Perempuan")}
            </option>
            <option value="other" className={AUTH_OPTION_CLASS}>
              {t("auth.signup.step2.gender_other", "Lainnya")}
            </option>
            <option value="prefer_not_to_say" className={AUTH_OPTION_CLASS}>
              {t(
                "auth.signup.step2.gender_private",
                "Tidak ingin menyebutkan",
              )}
            </option>
          </select>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onBack}
            className={`${AUTH_SECONDARY_BTN} flex-1`}
          >
            <FiArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t("auth.signup.nav.back", "Kembali")}</span>
          </button>
          <button type="submit" className={`${AUTH_PRIMARY_BTN} flex-1`}>
            <span>{t("auth.signup.nav.next", "Lanjut")}</span>
            <FiArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </motion.div>
  );
}
