"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useI18n } from "@/i18n/I18nProvider";

export function SignInErrorReader({
  setError,
}: {
  setError: (error: string | null) => void;
}) {
  const searchParams = useSearchParams();
  const { t } = useI18n();

  useEffect(() => {
    const error = searchParams?.get("error");
    if (error) {
      switch (error) {
        case "CredentialsSignin":
          setError(
            t(
              "auth.error.invalid_credentials",
              "Email atau kata sandi tidak valid. Silakan coba lagi.",
            ),
          );
          break;
        case "Configuration":
          setError(
            t(
              "auth.error.configuration",
              "Terjadi masalah saat proses masuk. Silakan coba lagi nanti.",
            ),
          );
          break;
        default:
          setError(
            t(
              "auth.error.unexpected",
              "Terjadi kesalahan tak terduga. Silakan coba lagi.",
            ),
          );
      }
    }
  }, [searchParams, setError, t]);

  return null;
}
