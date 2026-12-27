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
import { FiArrowLeft, FiArrowRight, FiBook, FiMapPin } from "@/icons";

interface SignupStep3Props {
  formData: {
    university: string;
    major: string;
    yearOfStudy: string;
    city: string;
  };
  onChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => void;
  onNext: () => void;
  onBack: () => void;
}

export default function SignupStep3({
  formData,
  onChange,
  onNext,
  onBack,
}: SignupStep3Props) {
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
          {t("auth.signup.step3.title", "Profil akademikmu")}
        </h1>
        <p className="mt-1 text-sm text-white/65">
          {t(
            "auth.signup.step3.subtitle",
            "Semua kolom di sini opsional — bisa diubah kapan saja.",
          )}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="university" className={AUTH_LABEL_CLASS}>
              {t("auth.signup.step3.university", "Universitas")}
            </label>
            <div className="group relative">
              <FiBook className={AUTH_ICON_LEFT} aria-hidden="true" />
              <input
                type="text"
                id="university"
                name="university"
                autoComplete="organization"
                value={formData.university}
                onChange={onChange}
                className={AUTH_INPUT_ICON_LEFT}
                placeholder={t(
                  "auth.signup.step3.university_placeholder",
                  "cth. Universitas Gadjah Mada",
                )}
              />
            </div>
          </div>

          <div>
            <label htmlFor="major" className={AUTH_LABEL_CLASS}>
              {t("auth.signup.step3.major", "Program studi")}
            </label>
            <input
              type="text"
              id="major"
              name="major"
              value={formData.major}
              onChange={onChange}
              className={AUTH_INPUT_CLASS}
              placeholder={t(
                "auth.signup.step3.major_placeholder",
                "cth. Psikologi",
              )}
            />
          </div>
        </div>

        <div>
          <label htmlFor="yearOfStudy" className={AUTH_LABEL_CLASS}>
            {t("auth.signup.step3.year", "Tahun angkatan")}
          </label>
          <select
            id="yearOfStudy"
            name="yearOfStudy"
            value={formData.yearOfStudy}
            onChange={onChange}
            className={AUTH_SELECT_CLASS}
          >
            <option value="" className={AUTH_OPTION_CLASS}>
              {t("auth.signup.step3.year_placeholder", "Pilih angkatan")}
            </option>
            <option value="1" className={AUTH_OPTION_CLASS}>
              {t("auth.signup.step3.year_1", "Tahun ke-1")}
            </option>
            <option value="2" className={AUTH_OPTION_CLASS}>
              {t("auth.signup.step3.year_2", "Tahun ke-2")}
            </option>
            <option value="3" className={AUTH_OPTION_CLASS}>
              {t("auth.signup.step3.year_3", "Tahun ke-3")}
            </option>
            <option value="4" className={AUTH_OPTION_CLASS}>
              {t("auth.signup.step3.year_4", "Tahun ke-4")}
            </option>
            <option value="5" className={AUTH_OPTION_CLASS}>
              {t("auth.signup.step3.year_5", "Tahun ke-5")}
            </option>
            <option value="6" className={AUTH_OPTION_CLASS}>
              {t("auth.signup.step3.year_6", "Tahun ke-6")}
            </option>
            <option value="graduate" className={AUTH_OPTION_CLASS}>
              {t("auth.signup.step3.year_graduate", "Pascasarjana")}
            </option>
          </select>
        </div>

        <div>
          <label htmlFor="city" className={AUTH_LABEL_CLASS}>
            {t("auth.signup.step3.city", "Kota")}
          </label>
          <div className="group relative">
            <FiMapPin className={AUTH_ICON_LEFT} aria-hidden="true" />
            <input
              type="text"
              id="city"
              name="city"
              autoComplete="address-level2"
              value={formData.city}
              onChange={onChange}
              className={AUTH_INPUT_ICON_LEFT}
              placeholder={t(
                "auth.signup.step3.city_placeholder",
                "cth. Yogyakarta",
              )}
            />
          </div>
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
