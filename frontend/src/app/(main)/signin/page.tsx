"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import Link from "next/link";
import { motion } from "framer-motion";

import { AuthShell } from "@/components/auth/AuthShell";
import { AuthUgmGoogleButton } from "@/components/auth/AuthUgmGoogleButton";
import {
  AUTH_ERROR_BANNER,
  AUTH_ICON_LEFT,
  AUTH_INPUT_ICON_BOTH,
  AUTH_INPUT_ICON_LEFT,
  AUTH_LABEL_CLASS,
  AUTH_PRIMARY_BTN,
  AUTH_TOGGLE_BTN,
} from "@/components/auth/authStyles";
import { FOCUS_RING } from "@/components/ui/a11y";
import { useI18n } from "@/i18n/I18nProvider";
import { sanitizeCallbackUrl } from "@/lib/safeCallbackUrl";
import {
  FiAlertCircle,
  FiArrowRight,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
} from "@/icons";

import { SignInErrorReader } from "./components/SignInErrorReader";
import { validateSignInCredentials } from "./constants";

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const { t } = useI18n();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rawCallbackUrl = searchParams.get("callbackUrl");

  useEffect(() => {
    if (status === "authenticated") {
      const roleDefault =
        session?.user?.role === "admin" ? "/admin/conversations" : "/dashboard";
      const destination = sanitizeCallbackUrl(rawCallbackUrl, roleDefault);
      router.push(destination);
    }
  }, [status, session, router, rawCallbackUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const validationError = validateSignInCredentials(email, password, t);
    if (validationError) {
      setError(validationError);
      setIsLoading(false);
      return;
    }

    try {
      const result = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (result?.error) {
        if (result.error === "CredentialsSignin") {
          setError(
            t(
              "auth.signin.error.invalid_credentials",
              "Email atau kata sandi salah. Coba lagi.",
            ),
          );
        } else {
          setError(
            `${t("auth.signin.error.failed_prefix", "Masuk gagal:")} ${result.error}`,
          );
        }
      } else if (!result?.ok) {
        setError(t("auth.signin.error.generic", "Masuk gagal. Coba lagi."));
      }
    } catch (err: unknown) {
      setError(
        t(
          "auth.signin.error.unexpected",
          "Terjadi kesalahan tak terduga. Coba lagi.",
        ),
      );
      console.error("Sign in error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell mode="signin">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          {t("auth.signin.title", "Selamat datang kembali")}
        </h1>
        <p className="mt-1 text-sm text-white/65">
          {t(
            "auth.signin.subtitle",
            "Masuk untuk melanjutkan percakapan dan jurnalmu bersama Aika.",
          )}
        </p>
      </div>

      <Suspense fallback={null}>
        <SignInErrorReader setError={setError} />
      </Suspense>

      {error && (
        <motion.div
          role="alert"
          aria-live="assertive"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className={AUTH_ERROR_BANNER}
        >
          <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E88D72]" aria-hidden="true" />
          <span>{error}</span>
        </motion.div>
      )}

      <AuthUgmGoogleButton />

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="whitespace-nowrap text-xs text-white/50">
          {t("auth.signin.or_email", "atau masuk dengan email")}
        </span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className={AUTH_LABEL_CLASS}>
            {t("auth.signin.email_label", "Alamat email")}
          </label>
          <div className="group relative">
            <FiMail className={AUTH_ICON_LEFT} aria-hidden="true" />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={AUTH_INPUT_ICON_LEFT}
              placeholder={t("auth.signin.email_placeholder", "nama@email.com")}
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="password"
              className="block text-xs font-medium tracking-wide text-white/75"
            >
              {t("auth.signin.password_label", "Kata sandi")}
            </label>
            <Link
              href="/forgot-password"
              className={`rounded-sm text-xs font-medium text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFD55C] transition-colors ${FOCUS_RING}`}
            >
              {t("auth.signin.forgot_password", "Lupa kata sandi?")}
            </Link>
          </div>
          <div className="group relative">
            <FiLock className={AUTH_ICON_LEFT} aria-hidden="true" />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={AUTH_INPUT_ICON_BOTH}
              placeholder={t(
                "auth.signin.password_placeholder",
                "Masukkan kata sandi kamu",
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
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className={`${AUTH_PRIMARY_BTN} mt-2 w-full`}
        >
          {isLoading ? (
            <>
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-[#001D58]/30 border-t-[#001D58]"
                aria-hidden="true"
              />
              <span>{t("auth.signin.submitting", "Memproses...")}</span>
            </>
          ) : (
            <>
              <span>{t("auth.signin.submit", "Masuk")}</span>
              <FiArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 border-t border-white/10 pt-5 text-center text-xs leading-relaxed text-white/55">
        {t("auth.signin.legal_prefix", "Dengan masuk, kamu menyetujui")}{" "}
        <Link
          href="/terms"
          className={`rounded-sm font-medium text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFD55C] transition-colors ${FOCUS_RING}`}
        >
          {t("auth.signin.terms", "Syarat & Ketentuan")}
        </Link>{" "}
        {t("auth.signin.legal_and", "dan")}{" "}
        <Link
          href="/privacy"
          className={`rounded-sm font-medium text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFD55C] transition-colors ${FOCUS_RING}`}
        >
          {t("auth.signin.privacy", "Kebijakan Privasi")}
        </Link>
        .
      </p>
    </AuthShell>
  );
}

export default function SignIn() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-transparent pt-24" />}>
      <SignInContent />
    </Suspense>
  );
}
