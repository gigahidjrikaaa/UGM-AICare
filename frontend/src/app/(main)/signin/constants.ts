const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type TranslateFn = (key: string, fallback?: string) => string;

const defaultTranslate: TranslateFn = (_key, fallback) => fallback ?? _key;

export function validateSignInCredentials(
  email: string,
  password: string,
  t: TranslateFn = defaultTranslate,
): string | null {
  if (!email || !password) {
    return t("auth.signin.validation.required", "Mohon isi semua kolom.");
  }
  if (!EMAIL_REGEX.test(email)) {
    return t("auth.signin.validation.email", "Masukkan alamat email yang valid.");
  }
  if (password.length < 8) {
    return t(
      "auth.signin.validation.password_min",
      "Kata sandi minimal 8 karakter.",
    );
  }
  return null;
}
