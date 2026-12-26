"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import axios from "axios";
import { motion } from "framer-motion";
import Link from "next/link";
import apiClient from "@/services/api";
import {
  FiLock,
  FiAlertCircle,
  FiEye,
  FiEyeOff,
  FiArrowLeft,
  FiCheckCircle,
  FiLoader,
} from "@/icons";

function ResetPasswordFallback() {
  return (
    <div className="min-h-screen bg-transparent text-white flex flex-col pt-24">
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="bg-white/10 backdrop-blur-md p-8 rounded-2xl border border-white/20 shadow-lg max-w-md w-full text-center">
          <FiLoader className="w-8 h-8 text-[#FFCA40] animate-spin mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Memeriksa Tautan</h2>
          <p className="text-gray-300">Mohon tunggu, kami memeriksa tautan atur ulangmu...</p>
        </div>
      </div>
    </div>
  );
}

function extractApiError(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { detail?: string; message?: string } | undefined;
    return data?.detail || data?.message || fallback;
  }
  return fallback;
}

function ResetPasswordContent() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState<string>("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isValidatingToken, setIsValidatingToken] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [tokenValid, setTokenValid] = useState(false);

  const searchParams = useSearchParams();

  useEffect(() => {
    const tokenParam = searchParams.get("token");
    if (!tokenParam) {
      setError("Tautan atur ulang tidak ditemukan");
      setIsValidatingToken(false);
      return;
    }

    setToken(tokenParam);
    void validateToken(tokenParam);
  }, [searchParams]);

  const validateToken = async (resetToken: string) => {
    try {
      const { data } = await apiClient.post<{
        valid?: boolean;
        email?: string;
        message?: string;
      }>("/auth/validate-reset-token", { token: resetToken });

      if (data.valid) {
        setTokenValid(true);
        setEmail(data.email || "");
      } else {
        setError(data.message || "Tautan atur ulang tidak valid atau kedaluwarsa");
        setTokenValid(false);
      }
    } catch (err: unknown) {
      setError(extractApiError(err, "Gagal memvalidasi tautan atur ulang"));
      setTokenValid(false);
    } finally {
      setIsValidatingToken(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    if (!newPassword || !confirmPassword) {
      setError("Mohon isi semua kolom.");
      setIsLoading(false);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Kata sandi tidak sama.");
      setIsLoading(false);
      return;
    }

    if (newPassword.length < 8) {
      setError("Kata sandi minimal 8 karakter.");
      setIsLoading(false);
      return;
    }

    const hasUpperCase = /[A-Z]/.test(newPassword);
    const hasLowerCase = /[a-z]/.test(newPassword);
    const hasNumbers = /\d/.test(newPassword);

    if (!hasUpperCase || !hasLowerCase || !hasNumbers) {
      setError("Kata sandi harus memuat minimal satu huruf besar, satu huruf kecil, dan satu angka.");
      setIsLoading(false);
      return;
    }

    try {
      const { data } = await apiClient.post<{ success?: boolean; message?: string }>(
        "/auth/reset-password",
        {
          token,
          new_password: newPassword,
          confirm_password: confirmPassword,
        },
      );

      if (data.success) {
        setSuccess(true);
      } else {
        setError(data.message || "Gagal mengatur ulang kata sandi. Coba lagi.");
      }
    } catch (err: unknown) {
      setError(extractApiError(err, "Terjadi kesalahan tak terduga. Coba lagi."));
      console.error("Password reset error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isValidatingToken) {
    return <ResetPasswordFallback />;
  }

  if (success) {
    return (
      <div className="min-h-screen bg-transparent text-white flex flex-col pt-24">
        <div className="flex-1 flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
            className="bg-white/10 backdrop-blur-md p-8 rounded-2xl border border-white/20 shadow-lg max-w-md w-full text-center"
          >
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center">
                <FiCheckCircle className="w-10 h-10 text-green-400" />
              </div>
            </div>
            <h1 className="text-2xl font-bold mb-4">Kata Sandi Berhasil Diatur Ulang</h1>
            <p className="text-gray-300 mb-8">
              Kata sandi berhasil diatur ulang. Kamu bisa masuk dengan kata sandi baru.
            </p>
            <Link
              href="/signin"
              className="w-full flex items-center justify-center px-4 py-3 bg-[#FFCA40] text-[#001D58] font-semibold rounded-lg hover:bg-opacity-90 transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
            >
              Lanjut ke Masuk
            </Link>
          </motion.div>
        </div>
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div className="min-h-screen bg-transparent text-white flex flex-col pt-24">
        <div className="flex-1 flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
            className="bg-white/10 backdrop-blur-md p-8 rounded-2xl border border-white/20 shadow-lg max-w-md w-full text-center"
          >
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center">
                <FiAlertCircle className="w-10 h-10 text-red-400" />
              </div>
            </div>
            <h1 className="text-2xl font-bold mb-4">Tautan Tidak Valid</h1>
            <p className="text-gray-300 mb-8">
              {error || "Tautan atur ulang ini tidak valid atau sudah kedaluwarsa. Minta tautan baru."}
            </p>
            <div className="space-y-4">
              <Link
                href="/forgot-password"
                className="w-full flex items-center justify-center px-4 py-3 bg-[#FFCA40] text-[#001D58] font-semibold rounded-lg hover:bg-opacity-90 transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
              >
                Minta Tautan Baru
              </Link>
              <Link
                href="/signin"
                className="block w-full px-4 py-3 text-white/70 hover:text-white border border-white/20 hover:border-white/40 rounded-lg transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
              >
                <FiArrowLeft className="inline mr-2" />
                Kembali ke Masuk
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent text-white flex flex-col pt-24">
      <div className="p-6">
        <Link href="/signin" className="inline-flex items-center text-white/70 hover:text-white transition-colors">
          <FiArrowLeft className="mr-2" />
          Kembali ke Masuk
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
          className="bg-white/10 backdrop-blur-md p-8 rounded-2xl border border-white/20 shadow-lg max-w-md w-full"
        >
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-[#FFCA40]/20 rounded-full flex items-center justify-center">
                <FiLock className="w-8 h-8 text-[#FFCA40]" />
              </div>
            </div>
            <h1 className="text-2xl font-bold mb-2">Atur Ulang Kata Sandi</h1>
            {email && (
              <p className="text-gray-300">Atur ulang kata sandi untuk {email}</p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="newPassword" className="block text-sm font-medium mb-2">
                Kata Sandi Baru
              </label>
              <div className="relative">
                <FiLock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  id="newPassword"
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full pl-12 pr-12 py-3 bg-white/5 border border-white/20 rounded-lg focus:outline-none focus:border-[#FFCA40] focus:ring-2 focus:ring-[#FFCA40]/20 transition-colors duration-150 text-white placeholder-gray-400"
                  placeholder="Masukkan kata sandi baru"
                  required
                />
                <button
                  type="button"
                  aria-label={showNewPassword ? "Sembunyikan kata sandi baru" : "Tampilkan kata sandi baru"}
                  aria-pressed={showNewPassword}
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                >
                  {showNewPassword ? <FiEyeOff className="w-5 h-5" /> : <FiEye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium mb-2">
                Konfirmasi Kata Sandi
              </label>
              <div className="relative">
                <FiLock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-12 pr-12 py-3 bg-white/5 border border-white/20 rounded-lg focus:outline-none focus:border-[#FFCA40] focus:ring-2 focus:ring-[#FFCA40]/20 transition-colors duration-150 text-white placeholder-gray-400"
                  placeholder="Ulangi kata sandi baru"
                  required
                />
                <button
                  type="button"
                  aria-label={showConfirmPassword ? "Sembunyikan konfirmasi kata sandi" : "Tampilkan konfirmasi kata sandi"}
                  aria-pressed={showConfirmPassword}
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                >
                  {showConfirmPassword ? <FiEyeOff className="w-5 h-5" /> : <FiEye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-lg p-4">
              <h3 className="text-sm font-medium mb-2">Persyaratan Kata Sandi:</h3>
              <ul className="text-xs text-gray-300 space-y-1">
                <li className="flex items-center">
                  <div className={`w-2 h-2 rounded-full mr-2 ${newPassword.length >= 8 ? "bg-green-400" : "bg-gray-500"}`} />
                  Minimal 8 karakter
                </li>
                <li className="flex items-center">
                  <div className={`w-2 h-2 rounded-full mr-2 ${/[A-Z]/.test(newPassword) ? "bg-green-400" : "bg-gray-500"}`} />
                  Satu huruf besar
                </li>
                <li className="flex items-center">
                  <div className={`w-2 h-2 rounded-full mr-2 ${/[a-z]/.test(newPassword) ? "bg-green-400" : "bg-gray-500"}`} />
                  Satu huruf kecil
                </li>
                <li className="flex items-center">
                  <div className={`w-2 h-2 rounded-full mr-2 ${/\d/.test(newPassword) ? "bg-green-400" : "bg-gray-500"}`} />
                  Satu angka
                </li>
              </ul>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center p-4 bg-red-500/20 border border-red-500/30 rounded-lg"
              >
                <FiAlertCircle className="w-5 h-5 text-red-400 mr-3 flex-shrink-0" />
                <span className="text-sm text-red-200">{error}</span>
              </motion.div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center px-4 py-3 bg-[#FFCA40] text-[#001D58] font-semibold rounded-lg hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/20 transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <FiLoader className="w-5 h-5 mr-2 animate-spin" />
                  Mengatur ulang...
                </>
              ) : (
                "Atur Ulang Kata Sandi"
              )}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}

export default function ResetPassword() {
  return (
    <Suspense fallback={<ResetPasswordFallback />}>
      <ResetPasswordContent />
    </Suspense>
  );
}