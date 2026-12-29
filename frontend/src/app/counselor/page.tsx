'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  FiLock,
  FiMail,
  FiAlertCircle,
  FiLogIn,
  FiEye,
  FiEyeOff,
  FiHeart,
} from '@/icons';
import { signIn, useSession } from 'next-auth/react';
import AmbientParticleLayer from '@/components/ui/AmbientParticleLayer';
import {
  FOCUS_RING,
  SANCTUARY_CONTROLS,
  SANCTUARY_EASING,
  SANCTUARY_MOTION,
  SANCTUARY_SURFACES,
} from '@/lib/designSystem';

export default function CounselorLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState('');
  const router = useRouter();
  const { data: session, status } = useSession();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('sessionExpired') === 'true') {
        setSessionExpiredMessage('Your session has expired. Please log in again.');
        window.history.replaceState({}, '', '/counselor');
      }
      localStorage.removeItem('counselor-session-cleared');
    }

    if (status === 'authenticated') {
      if (['counselor', 'admin', 'peer_supporter'].includes(session?.user?.role ?? '')) {
        const urlParams = new URLSearchParams(window.location.search);
        const returnUrl = urlParams.get('returnUrl');
        router.push(returnUrl || '/counselor/dashboard');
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
          setError('Login failed. Please check your credentials and ensure you have counselor access.');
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

  if (
    status === 'loading' ||
    (status === 'authenticated' &&
      ['counselor', 'admin', 'peer_supporter'].includes(session?.user?.role ?? ''))
  ) {
    return (
      <div className="min-h-screen bg-[#001D58] flex items-center justify-center">
        <div role="status" aria-live="polite" className="text-sm font-medium text-slate-300 animate-pulse motion-reduce:animate-none">
          Loading Counselor Portal...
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
        {/* Logo and Title */}
        <div className="text-center mb-7">
          <div className="flex items-center justify-center mb-4">
            <div className="w-14 h-14 bg-[#04112E]/90 border border-[#FFCA40]/30 rounded-2xl flex items-center justify-center">
              <FiHeart className="w-7 h-7 text-[#FFCA40]" aria-hidden="true" />
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F8FAFC] mb-1.5">
            Counselor Panel
          </h1>
          <p className="text-slate-400 text-sm">UGM-AICare Clinical Access</p>
        </div>

        {/* Login Card */}
        <div className={SANCTUARY_SURFACES.frame}>
          <div className={SANCTUARY_SURFACES.topGoldHairline} aria-hidden="true" />
          <div className="p-6 sm:p-8">
            {sessionExpiredMessage && (
              <div
                role="status"
                aria-live="polite"
                className={`${SANCTUARY_CONTROLS.alertMist} mb-5 border-[#FFCA40]/30 bg-[#FFCA40]/12 text-[#FFCA40]`}
              >
                <FiAlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <p className="text-sm">{sessionExpiredMessage}</p>
              </div>
            )}

            {error && (
              <div role="alert" aria-live="assertive" className={`${SANCTUARY_CONTROLS.alertTerracotta} mb-5`}>
                <FiAlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <p className="text-sm">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <FiMail className="h-4 w-4 text-white/40 group-focus-within:text-[#FFCA40] transition-colors duration-150" aria-hidden="true" />
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${SANCTUARY_SURFACES.input} pl-10`}
                    placeholder="counselor@ugm.ac.id"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <FiLock className="h-4 w-4 text-white/40 group-focus-within:text-[#FFCA40] transition-colors duration-150" aria-hidden="true" />
                  </div>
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
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <FiLogIn className="w-4 h-4" aria-hidden="true" />
                    <span>Sign In to Panel</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-white/10 text-center">
              <p className="text-xs text-slate-400 leading-relaxed">
                For clinical staff and counselors only.
                <br />
                Need access? Contact{' '}
                <a href="mailto:admin@ugm.ac.id" className={`text-slate-300 underline decoration-white/25 underline-offset-2 rounded ${FOCUS_RING}`}>
                  admin@ugm.ac.id
                </a>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <p className="text-sm text-slate-400">
            Not a counselor?{' '}
            <Link
              href="/signin"
              className={`rounded text-[#FFCA40] font-medium [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFD770] ${SANCTUARY_MOTION.control} ${FOCUS_RING}`}
            >
              Student Login
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
