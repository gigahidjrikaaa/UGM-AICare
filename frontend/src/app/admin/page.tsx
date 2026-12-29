'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  FiLock,
  FiMail,
  FiAlertCircle,
  FiLogIn,
  FiEye,
  FiEyeOff,
  FiShield,
} from '@/icons';
import { signIn, useSession } from 'next-auth/react';
import Image from 'next/image';
import AmbientParticleLayer from '@/components/ui/AmbientParticleLayer';
import {
  FOCUS_RING,
  SANCTUARY_CONTROLS,
  SANCTUARY_EASING,
  SANCTUARY_MOTION,
  SANCTUARY_SURFACES,
} from '@/lib/designSystem';

export default function AdminLoginPage() {
  const [email, setEmail] = useState(process.env.NEXT_PUBLIC_ADMIN_EMAIL_DEFAULT || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState('');
  const router = useRouter();
  const { data: session, status } = useSession();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('sessionExpired') === 'true') {
        setSessionExpiredMessage('Your session has expired. Please log in again.');
        window.history.replaceState({}, '', '/admin');
      }
      localStorage.removeItem('admin-session-cleared');
    }

    if (status === 'authenticated') {
      if (session?.user?.role === 'admin') {
        const urlParams = new URLSearchParams(window.location.search);
        const returnUrl = urlParams.get('returnUrl');
        router.push(returnUrl || '/admin/conversations');
      } else {
        router.push('/signin');
      }
    }
  }, [status, session, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const result = await signIn('credentials', {
        redirect: false,
        email,
        password,
      });

      if (result?.error) {
        if (result.error === 'CredentialsSignin') {
          setError('Invalid email or password. Please try again.');
        } else {
          setError('Login failed. Please check your credentials and ensure you have admin rights.');
        }
      } else if (!result?.ok) {
        setError('Login failed. Please check your credentials.');
      }
    } catch (err: unknown) {
      setError('An unexpected error occurred during login.');
      console.error('Login submission error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (status === 'loading' || (status === 'authenticated' && session?.user?.role === 'admin')) {
    return (
      <div className="min-h-screen bg-[#001D58] flex items-center justify-center">
        <div role="status" aria-live="polite" className="text-sm font-medium text-slate-300 animate-pulse motion-reduce:animate-none">
          Loading Admin Access...
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#001D58] flex flex-col items-center justify-center p-4">
      <AmbientParticleLayer />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: SANCTUARY_EASING }}
        className="relative z-10 w-full max-w-md"
      >
        <div className={SANCTUARY_SURFACES.frame}>
          <div className={SANCTUARY_SURFACES.topGoldHairline} aria-hidden="true" />
          <div className="p-6 sm:p-8">
            <div className="flex flex-col items-center mb-6 text-center">
              <Image
                src="/UGM_Lambang.png"
                alt="UGM AICare Logo"
                width={56}
                height={56}
                className="mb-3.5"
              />
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F8FAFC]">
                Admin Panel
              </h1>
              <p className="text-slate-400 text-sm mt-1">UGM-AICare Management</p>
            </div>

            {sessionExpiredMessage && (
              <div
                role="status"
                aria-live="polite"
                className={`${SANCTUARY_CONTROLS.alertMist} mb-5 border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]`}
              >
                <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="text-sm">{sessionExpiredMessage}</span>
              </div>
            )}

            {error && (
              <div role="alert" aria-live="assertive" className={`${SANCTUARY_CONTROLS.alertTerracotta} mb-5`}>
                <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="text-sm">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Admin Email Address
                </label>
                <div className="relative group">
                  <FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40 group-focus-within:text-[#FFCA40] transition-colors duration-150" aria-hidden="true" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${SANCTUARY_SURFACES.input} pl-10`}
                    placeholder="admin@ugm.ac.id"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Password
                </label>
                <div className="relative group">
                  <FiLock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40 group-focus-within:text-[#FFCA40] transition-colors duration-150" aria-hidden="true" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${SANCTUARY_SURFACES.input} pl-10 pr-11`}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className={`absolute inset-y-0 right-0 pr-3 flex items-center rounded-r-xl text-white/40 [@media(hover:hover)_and_(pointer:fine)]:hover:text-slate-200 ${SANCTUARY_MOTION.control} ${FOCUS_RING}`}
                  >
                    {showPassword ? <FiEyeOff className="h-4 w-4" aria-hidden="true" /> : <FiEye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className={`${SANCTUARY_CONTROLS.btnPrimary} w-full sm:w-full`}
              >
                {isLoading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#000B1F]/30 border-t-[#000B1F] motion-reduce:animate-none" aria-hidden="true" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <FiLogIn className="h-4 w-4" aria-hidden="true" />
                    <span>Sign In Securely</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-white/10 text-center">
              <Link
                href="/signin"
                className={`rounded text-xs sm:text-sm text-slate-400 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#F8FAFC] ${SANCTUARY_MOTION.control} ${FOCUS_RING}`}
              >
                Are you a user? Go to user login
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-2.5 text-center">
          <p className="text-xs text-slate-400">
            For authorized personnel only. All access is monitored.
          </p>
          <div className="inline-flex items-center justify-center gap-1.5 text-xs text-[#6EC4A7]">
            <FiShield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Data encrypted in transit and at rest</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
