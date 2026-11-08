"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession, signIn } from "next-auth/react";
import Image from "next/image";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiAlertCircle,
  FiAlertTriangle,
  FiInfo,
  FiLogIn,
  FiMessageSquare,
  FiShield,
  FiTrash2,
  FiUsers,
} from "@/icons";

export default function SignIn() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tipIndex, setTipIndex] = useState(0);
  
  const mentalHealthTips: Array<{
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    message: string;
  }> = [
    {
      icon: FiMessageSquare,
      title: "Apa yang Aika lakukan",
      message: "Aika membantu kamu merapikan apa yang ada di pikiranmu dan memilih satu langkah praktis berikutnya."
    },
    {
      icon: FiShield,
      title: "Privasi",
      message: "Percakapan terenkripsi saat dikirim. Membagikan apa pun ke konselor bersifat opt-in."
    },
    {
      icon: FiUsers,
      title: "Jembatan ke layanan kampus",
      message: "Saat kamu ingin dukungan profesional, Aika membantumu menjangkau layanan UGM (GMC/HPU)."
    },
    {
      icon: FiAlertTriangle,
      title: "Saat krisis",
      message: "Hubungi 112 atau SEJIWA (119) segera. Aika bisa menampilkan sumber daya krisis, tetapi bukan penanganan darurat."
    },
    {
      icon: FiTrash2,
      title: "Datamu",
      message: "Kamu mengatur apa yang dibagikan, dan bisa meminta penghapusan datamu."
    },
    {
      icon: FiInfo,
      title: "Yang bukan Aika",
      message: "Langkah awal, bukan pengganti perawatan profesional atau darurat."
    }
  ];

  useEffect(() => {
    if (status === "authenticated") {
      if (session?.user?.role === 'admin') {
        router.push('/admin/conversations');
      } else {
        router.push("/dashboard");
      }
    }
  }, [status, session, router]);

  // Rotate tips every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % mentalHealthTips.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [mentalHealthTips.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    // Basic client-side validation
    if (!email || !password) {
      setError("Mohon isi semua kolom.");
      setIsLoading(false);
      return;
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Masukkan alamat email yang valid.");
      setIsLoading(false);
      return;
    }

    // Password strength validation (minimum 8 characters)
    if (password.length < 8) {
      setError("Kata sandi minimal 8 karakter.");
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
      // On success, the useEffect for status change will handle the redirect.
    } catch (err: unknown) {
      setError("Terjadi kesalahan tak terduga. Coba lagi.");
      console.error("Sign in error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex relative pt-24">
      {/* Left Side - Product Info Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden z-10">
        <div className="flex flex-col justify-between px-12 py-12 w-full">
          {/* Brand Header */}
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FFCA40]/90 flex items-center justify-center shadow-[0_0_25px_rgba(255,202,64,0.25)]">
              <Image
                src="/aicare_logo.png"
                alt="UGM-AICare"
                width={28}
                height={28}
                className="w-7 h-7"
              />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-white/50">UGM-AICare • Aika</p>
              <h2 className="text-2xl font-bold text-white">Dukungan yang stabil, untuk kehidupan kampus</h2>
            </div>
          </div>

          {/* Focus Panel */}
          <div className="mt-10 space-y-6">
            <div className="rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl p-8 shadow-[0_25px_80px_rgba(0,0,0,0.35)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-[#FFCA40]">
                  {(() => { const ActiveIcon = mentalHealthTips[tipIndex].icon; return <ActiveIcon className="w-5 h-5" />; })()}
                </div>
                <div>
                  <p className="text-xs text-white/60 uppercase tracking-widest">Perlu diketahui</p>
                  <h3 className="text-xl font-semibold text-white">{mentalHealthTips[tipIndex].title}</h3>
                </div>
              </div>
              <motion.p
                key={tipIndex}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="text-white/80 text-base leading-relaxed mt-4"
              >
                {mentalHealthTips[tipIndex].message}
              </motion.p>

              <div className="flex gap-2 mt-6">
                {mentalHealthTips.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setTipIndex(index)}
                    aria-label={`Lihat info ${index + 1}: ${mentalHealthTips[index].title}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      index === tipIndex ? "w-8 bg-[#FFCA40]" : "w-2 bg-white/20 hover:bg-white/40"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {[
                { label: "Ketersediaan", value: "Kapan saja" },
                { label: "Nomor krisis", value: "112 · 119" },
                { label: "Berbagi data", value: "Hanya dengan izin" }
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-center backdrop-blur"
                >
                  <p className="text-sm font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-white/60 uppercase tracking-wider">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Trust Strip */}
          <div className="flex items-center justify-between text-xs text-white/50">
            <span>Rahasia sejak desain</span>
            <span>Dukungan selaras UGM</span>
            <span>Alat coping terpandu</span>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-4 py-4 lg:px-6 lg:py-6 relative z-10">
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="bg-white/8 backdrop-blur-2xl p-6 lg:p-8 rounded-2xl border border-white/15 shadow-2xl max-w-lg w-full"
        >
          {/* Mobile Logo - Only visible on mobile */}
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
            <p className="text-white/70 text-sm">Masuk ke akun kamu</p>
          </div>

          {/* Desktop Header */}
          <div className="text-center mb-5 hidden lg:block">
            <h1 className="text-2xl font-bold text-white mb-2">Selamat Datang Kembali</h1>
            <p className="text-white/70 text-base">Masuk ke akun kamu</p>
          </div>
          
          {/* Error Message with Suspense */}
          <Suspense fallback={<div className="h-12"></div>}>
            <ErrorMessage setError={setError} />
          </Suspense>
          
          {/* Error Message */}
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
            {/* Email Input - Modern Style */}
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
                  className="w-full pl-10 pr-3 py-3 bg-white/8 border border-white/15 rounded-xl text-white placeholder-white/40 focus:ring-2 focus:ring-[#FFCA40]/50 focus:border-[#FFCA40]/50 outline-none transition-all duration-300 backdrop-blur-sm hover:bg-white/10"
                  placeholder="Masukkan alamat email kamu"
                />
              </div>
            </div>

            {/* Password Input - Modern Style */}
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
                  className="w-full pl-10 pr-10 py-3 bg-white/8 border border-white/15 rounded-xl text-white placeholder-white/40 focus:ring-2 focus:ring-[#FFCA40]/50 focus:border-[#FFCA40]/50 outline-none transition-all duration-300 backdrop-blur-sm hover:bg-white/10"
                  placeholder="Masukkan kata sandi kamu"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/40 hover:text-white/80 transition-colors p-1"
                >
                  {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
            </div>

            {/* Forgot Password Link */}
            <div className="text-right">
              <Link href="/forgot-password" className="text-sm text-[#FFCA40] hover:text-[#FFCA40]/80 transition-colors font-medium">
                Lupa kata sandi?
              </Link>
            </div>

            {/* Submit Button - Modern Gradient */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center px-4 py-3 bg-linear-to-r from-[#FFCA40] to-[#FFD700] text-[#001D58] font-semibold rounded-xl hover:from-[#FFD700] hover:to-[#FFCA40] focus:outline-none focus:ring-2 focus:ring-[#FFCA40] focus:ring-offset-2 focus:ring-offset-transparent transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed group shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              {isLoading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#001D58]"></div>
              ) : (
                <>
                  <FiLogIn className="mr-2 h-4 w-4 transform transition-transform duration-300 group-hover:translate-x-1" />
                  Masuk
                </>
              )}
            </button>
          </form>

          {/* Additional Options */}
          <div className="mt-5 space-y-3">
            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/20" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-3 bg-linear-to-br from-[#001d58] via-[#0a2a6e] to-[#173a7a] text-white/60 text-xs">atau lanjutkan dengan</span>
              </div>
            </div>

            {/* UGM Students Sign In */}
            <div className="text-center">
              <Link 
                href="/signin-ugm" 
                className="inline-flex items-center justify-center w-full px-3 py-2.5 bg-white/10 border border-white/20 rounded-xl text-white hover:bg-white/15 transition-all duration-300 group backdrop-blur-sm"
              >
                <FiShield className="mr-2 w-4 h-4 text-[#FFCA40]" />
                <span className="font-medium text-sm">Mahasiswa UGM - Lanjutkan dengan Google</span>
              </Link>
            </div>

            {/* Sign Up Link */}
            <div className="text-center">
              <div className="text-white/60 text-sm">
                Belum punya akun?{' '}
                <Link href="/signup" className="text-[#FFCA40] hover:text-[#FFCA40]/80 transition-colors font-medium">
                  Daftar di sini
                </Link>
              </div>
            </div>
          </div>

          {/* Trust Indicators */}
          <div className="mt-6 pt-4 border-t border-white/10">
            <div className="flex items-center justify-center space-x-4 text-white/40">
              <div className="flex items-center space-x-1">
                <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-xs">Secure Connection</span>
              </div>
              <div className="flex items-center space-x-1">
                <FiShield className="w-3 h-3" />
                <span className="text-xs">Privacy Protected</span>
              </div>
            </div>
          </div>

          {/* Terms and Privacy */}
          <p className="text-xs text-center text-white/40 mt-4">
            By signing in, you agree to our{' '}
            <Link href="/terms" className="text-[#FFCA40] hover:text-[#FFCA40]/80 transition-colors">
              Terms of Service
            </Link>{' '}
            and{' '}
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

function ErrorMessage({ setError }: { setError: (error: string | null) => void }) {
  const searchParams = useSearchParams();
  
  useEffect(() => {
    const error = searchParams?.get('error');
    if (error) {
      switch (error) {
        case 'CredentialsSignin':
          setError('Invalid email or password. Please try again.');
          break;
        case 'Configuration':
          setError('There was a problem signing you in. Please try again later.');
          break;
        default:
          setError('An unexpected error occurred. Please try again.');
      }
    }
  }, [searchParams, setError]);

  return null;
}