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

export interface PasswordRuleStatus {
  hasMinLength: boolean;
  hasUpperAndLower: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  isValid: boolean;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;

export function evaluatePasswordRules(password: string): PasswordRuleStatus {
  const hasMinLength = password.length >= 8;
  const hasUpperAndLower = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[@$!%*?&]/.test(password);
  const isValid =
    hasMinLength &&
    hasUpperAndLower &&
    hasNumber &&
    hasSpecial &&
    PASSWORD_REGEX.test(password);

  return {
    hasMinLength,
    hasUpperAndLower,
    hasNumber,
    hasSpecial,
    isValid,
  };
}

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
