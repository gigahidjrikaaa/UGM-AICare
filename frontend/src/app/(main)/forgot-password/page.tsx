"use client";

import { useState } from "react";
import axios from "axios";
import Image from "next/image";
import { motion } from "framer-motion";
import Link from "next/link";
import apiClient from "@/services/api";
import {
  FiMail,
  FiAlertCircle,
  FiSend,
  FiArrowLeft,
  FiCheckCircle,
} from "@/icons";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    if (!email) {
      setError("Mohon masukkan alamat email kamu.");
      setIsLoading(false);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Masukkan alamat email yang valid.");
      setIsLoading(false);
      return;
    }

    try {
      await apiClient.post("/auth/forgot-password", { email });
      setSuccess(true);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const detail =
          (err.response?.data as { detail?: string; message?: string } | undefined)
            ?.detail ||
          (err.response?.data as { detail?: string; message?: string } | undefined)
            ?.message;
        setError(detail || "Gagal mengirim email atur ulang. Coba lagi.");
      } else {
        setError("Terjadi kesalahan tak terduga. Coba lagi.");
      }
      console.error("Forgot password error:", err);
    } finally {
      setIsLoading(false);
    }
  };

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
            <h1 className="text-2xl font-bold mb-4">Cek Email Kamu</h1>
            <p className="text-gray-300 mb-8">
              Tautan atur ulang kata sandi sudah dikirim ke <span className="text-[#FFCA40] font-medium">{email}</span>.
              Cek email kamu dan ikuti instruksinya untuk mengatur ulang kata sandi.
            </p>
            <div className="space-y-4">
              <Link
                href="/signin"
                className="w-full flex items-center justify-center px-4 py-3 bg-[#FFCA40] text-[#001D58] font-semibold rounded-lg hover:bg-opacity-90 transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
              >
                <FiArrowLeft className="mr-2" />
                Kembali ke Masuk
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSuccess(false);
                  setEmail("");
                }}
                className="w-full px-4 py-3 text-white/70 hover:text-white border border-white/20 hover:border-white/40 rounded-lg transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
              >
                Kirim Email Lagi
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent text-white flex flex-col pt-24">
      <div className="flex-1 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
          className="bg-white/10 backdrop-blur-md p-8 rounded-2xl border border-white/20 shadow-lg max-w-md w-full"
        >
          <div className="flex justify-center mb-6">
            <Image
              src="/aika-avatar.png"
              alt="Aika"
              width={80}
              height={80}
              className="rounded-full bg-[#FFCA40]/20 p-2"
            />
          </div>
          <h1 className="text-2xl font-bold text-center mb-2">Lupa Kata Sandi?</h1>
          <p className="text-gray-300 text-center mb-8">
            Masukkan alamat email kamu dan kami akan mengirim tautan untuk mengatur ulang kata sandi.
          </p>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-500/20 border border-red-500/50 text-red-300 p-3 rounded-lg mb-6 flex items-center"
            >
              <FiAlertCircle className="mr-2 flex-shrink-0" />
              <span className="text-sm">{error}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-white/80 mb-1">
                Alamat Email
              </label>
              <div className="relative">
                <FiMail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/50" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 bg-white/5 border border-white/20 rounded-lg text-white placeholder-white/50 focus:ring-2 focus:ring-[#FFCA40] focus:border-[#FFCA40] outline-none transition-colors"
                  placeholder="nama@email.com"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center px-4 py-3 bg-[#FFCA40] text-[#001D58] font-semibold rounded-lg hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-[#FFCA40] focus:ring-offset-2 focus:ring-offset-[#001D58] transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-70 disabled:cursor-not-allowed group"
              >
                {isLoading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#001D58]"></div>
                ) : (
                  <FiSend className="mr-2 h-5 w-5 transform transition-transform duration-150 group-hover:translate-x-1" />
                )}
                {isLoading ? "Mengirim..." : "Kirim Tautan Atur Ulang"}
              </button>
            </div>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/signin"
              className="inline-flex items-center text-sm text-white/70 hover:text-white transition-colors"
            >
              <FiArrowLeft className="mr-2" size={16} />
              Kembali ke Masuk
            </Link>
          </div>

          <p className="text-xs text-center text-gray-400 mt-8">
            Sudah ingat kata sandi? <Link href="/signin" className="text-[#FFCA40] hover:underline">Masuk di sini</Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
