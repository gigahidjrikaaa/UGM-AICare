"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";

import { sanitizeCallbackUrl } from "@/lib/safeCallbackUrl";

import {
  FiAlertCircle,
  FiEye,
  FiEyeOff,
  FiLock,
  FiLogIn,
  FiMail,
  FiShield,
} from "@/icons";

import { SignInErrorReader } from "./components/SignInErrorReader";
import { SignInInfoPanel } from "./components/SignInInfoPanel";
import { MENTAL_HEALTH_TIPS, validateSignInCredentials } from "./constants";

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tipIndex, setTipIndex] = useState(0);

  const rawCallbackUrl = searchParams.get("callbackUrl");

  useEffect(() => {
    if (status === "authenticated") {
      const roleDefault =
        session?.user?.role === "admin" ? "/admin/conversations" : "/dashboard";
      const destination = sanitizeCallbackUrl(rawCallbackUrl, roleDefault);
      router.push(destination);
    }
  }, [status, session, router, rawCallbackUrl]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % MENTAL_HEALTH_TIPS.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const validationError = validateSignInCredentials(email, password);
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
          setError("Email atau kata sandi salah. Coba lagi.");
        } else {
          setError(`Masuk gagal: ${result.error}`);
        }
      } else if (!result?.ok) {
        setError("Masuk gagal. Coba lagi.");
      }
    } catch (err: unknown) {
      setError("Terjadi kesalahan tak terduga. Coba lagi.");
      console.error("Sign in error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex relative pt-24">
      <SignInInfoPanel tipIndex={tipIndex} onSelectTip={setTipIndex} />

      <div className="w-full lg:w-1/2 flex items-center justify-center px-4 py-4 lg:px-6 lg:py-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="bg-white/8 backdrop-blur-2xl p-6 lg:p-8 rounded-2xl border border-white/15 shadow-2xl max-w-lg w-full"
        >
          <div className="text-center mb-4 lg:hidden">
            <div className="mx-auto w-12 h-12 bg-linear-to-br from-[#FFCA40] to-[#FFD700] rounded-xl flex items-center justify-center mb-2 shadow-lg">
              <Image
                src="/aicare_logo.png"
                alt="UGM-AICare"
                width={24}
                height={24}
                className="w-6 h-6"
              />
            </div>
            <h1 className="text-xl font-bold text-white mb-1">Selamat Datang Kembali</h1>
          </div>

          <div className="text-center mb-5 hidden lg:block">
            <h1 className="text-2xl font-bold text-white mb-2">Selamat Datang Kembali</h1>
          </div>

          <Suspense fallback={<div className="h-12" />}>
            <SignInErrorReader setError={setError} />
          </Suspense>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-500/15 border border-red-500/30 text-red-300 p-3 rounded-xl mb-4 flex items-center backdrop-blur-sm"
            >
              <FiAlertCircle className="mr-2 shrink-0 w-4 h-4" />
              <span className="text-sm">{error}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="email" className="block text-sm font-medium text-white/90">
                Alamat Email
              </label>
              <div className="relative group">
                <FiMail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/40 w-4 h-4 group-focus-within:text-[#FFCA40] transition-colors" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3 py-3 bg-white/8 border border-white/15 rounded-xl text-white placeholder-white/40 focus:ring-2 focus:ring-[#FFCA40]/50 focus:border-[#FFCA40]/50 outline-none transition-[background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] backdrop-blur-sm hover:bg-white/10"
                  placeholder="Masukkan alamat email kamu"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="password" className="block text-sm font-medium text-white/90">
                Kata Sandi
              </label>
              <div className="relative group">
                <FiLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/40 w-4 h-4 group-focus-within:text-[#FFCA40] transition-colors" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 bg-white/8 border border-white/15 rounded-xl text-white placeholder-white/40 focus:ring-2 focus:ring-[#FFCA40]/50 focus:border-[#FFCA40]/50 outline-none transition-[background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] backdrop-blur-sm hover:bg-white/10"
                  placeholder="Masukkan kata sandi kamu"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/40 hover:text-white/80 transition-colors p-1"
                >
                  {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
            </div>

            <div className="text-right">
              <Link href="/forgot-password" className="text-sm text-[#FFCA40] hover:text-[#FFCA40]/80 transition-colors font-medium">
                Lupa kata sandi?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center px-4 py-3 bg-linear-to-r from-[#FFCA40] to-[#FFD700] text-[#001D58] font-semibold rounded-xl hover:from-[#FFD700] hover:to-[#FFCA40] focus:outline-none focus:ring-2 focus:ring-[#FFCA40] focus:ring-offset-2 focus:ring-offset-transparent transition-[color,background-color,opacity,transform,box-shadow] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] disabled:opacity-70 disabled:cursor-not-allowed group shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              {isLoading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#001D58]" />
              ) : (
                <>
                  <FiLogIn className="mr-2 h-4 w-4 transform transition-transform duration-300 group-hover:translate-x-1" />
                  Masuk
                </>
              )}
            </button>
          </form>

          <div className="mt-5 space-y-3">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/20" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-3 bg-linear-to-br from-[#001d58] via-[#0a2a6e] to-[#173a7a] text-white/60 text-xs">atau lanjutkan dengan</span>
              </div>
            </div>

            <div className="text-center">
              <Link
                href="/signin-ugm"
                className="inline-flex items-center justify-center w-full px-3 py-2.5 bg-white/10 border border-white/20 rounded-xl text-white hover:bg-white/15 transition-colors duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group backdrop-blur-sm"
              >
                <FiShield className="mr-2 w-4 h-4 text-[#FFCA40]" />
                <span className="font-medium text-sm">Mahasiswa UGM - Lanjutkan dengan Google</span>
              </Link>
            </div>

            <div className="text-center">
              <div className="text-white/60 text-sm">
                Belum punya akun?{" "}
                <Link href="/signup" className="text-[#FFCA40] hover:text-[#FFCA40]/80 transition-colors font-medium">
                  Daftar di sini
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10">
            <div className="flex items-center justify-center space-x-4 text-white/40">
              <div className="flex items-center space-x-1">
                <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                <span className="text-xs">Secure Connection</span>
              </div>
              <div className="flex items-center space-x-1">
                <FiShield className="w-3 h-3" />
                <span className="text-xs">Privacy Protected</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-center text-white/40 mt-4">
            By signing in, you agree to our{" "}
            <Link href="/terms" className="text-[#FFCA40] hover:text-[#FFCA40]/80 transition-colors">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-[#FFCA40] hover:text-[#FFCA40]/80 transition-colors">
              Privacy Policy
            </Link>
            .
          </p>
        </motion.div>
      </div>
    </div>
  );
}

export default function SignIn() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-transparent pt-24" />}>
      <SignInContent />
    </Suspense>
  );
}
