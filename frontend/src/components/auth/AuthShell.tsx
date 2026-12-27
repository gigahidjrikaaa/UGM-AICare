'use client';

import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';

import {
  BridgeGlyph,
  CompassGlyph,
  ShieldWaveGlyph,
} from '@/components/landing/CustomGlyphs';
import { FOCUS_RING } from '@/components/ui/a11y';
import { useI18n } from '@/i18n/I18nProvider';
import { EMERGENCY_DISPATCH, SEJIWA } from '@/lib/crisisContacts';

interface AuthShellProps {
  mode: 'signin' | 'signup';
  children: ReactNode;
}

const SANCTUARY_PILLARS = [
  {
    key: 'pillar1',
    Icon: ShieldWaveGlyph,
    titleKey: 'auth.shell.pillar1_title',
    titleFallback: 'Privasi terjaga',
    descKey: 'auth.shell.pillar1_desc',
    descFallback:
      'Percakapan terenkripsi saat dikirim. Berbagi informasi ke konselor bersifat sepenuhnya opt-in.',
  },
  {
    key: 'pillar2',
    Icon: CompassGlyph,
    titleKey: 'auth.shell.pillar2_title',
    titleFallback: 'Langkah kecil yang praktis',
    descKey: 'auth.shell.pillar2_desc',
    descFallback:
      'Latihan napas terpandu, panduan refleksi, dan strategi coping yang selaras dengan jadwal kuliahmu.',
  },
  {
    key: 'pillar3',
    Icon: BridgeGlyph,
    titleKey: 'auth.shell.pillar3_title',
    titleFallback: 'Jembatan ke layanan UGM',
    descKey: 'auth.shell.pillar3_desc',
    descFallback:
      'Saat kamu siap bicara dengan profesional, Aika membantu menyiapkan diri menuju GMC atau konseling kampus.',
  },
] as const;

export function AuthShell({ mode, children }: AuthShellProps) {
  const { t } = useI18n();

  const isSignIn = mode === 'signin';

  return (
    <div className="relative flex min-h-screen items-center bg-transparent pt-24 pb-16 overflow-x-clip">
      {/* Subtle CSS-only sanctuary glow matching HeroBackdrop without adding a canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div
          className="absolute -left-32 top-1/4 h-[30rem] w-[30rem] rounded-full opacity-25 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(255,202,64,0.18) 0%, rgba(0,29,88,0) 70%)',
          }}
        />
        <div
          className="absolute -right-24 top-10 h-[28rem] w-[28rem] rounded-full opacity-35 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(106,152,240,0.16) 0%, rgba(0,29,88,0) 70%)',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Desktop Editorial Sanctuary Panel */}
          <aside className="hidden lg:flex lg:col-span-5 flex-col gap-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#FFCA40]/30 bg-[#071A42]/90">
                <Image
                  src="/UGM_Lambang.png"
                  alt="UGM"
                  width={26}
                  height={26}
                  className="h-6 w-6 object-contain"
                />
              </div>
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-white/65">
                {t('auth.shell.eyebrow', 'UGM-AICare · Ruang Refleksi Mahasiswa')}
              </span>
            </div>

            <div className="space-y-4">
              <p className="text-3xl font-bold leading-[1.15] tracking-tight text-white text-balance xl:text-[2.25rem]">
                {isSignIn
                  ? t('auth.shell.signin_title_prefix', 'Ruang tenang untuk')
                  : t('auth.shell.signup_title_prefix', 'Mulai pelan,')}{' '}
                <span className="text-[#FFCA40]">
                  {isSignIn
                    ? t('auth.shell.signin_title_accent', 'kembali menata pikiran.')
                    : t('auth.shell.signup_title_accent', 'sesuai ritmemu sendiri.')}
                </span>
              </p>
              <p className="max-w-md text-sm leading-relaxed text-white/65">
                {isSignIn
                  ? t(
                      'auth.shell.signin_subtitle',
                      'Lanjutkan percakapan, refleksi harian, dan langkah kecil bersama Aika kapan pun hidup kampus terasa berat.',
                    )
                  : t(
                      'auth.shell.signup_subtitle',
                      'Buat akun pribadi mahasiswa dalam hitungan menit — atau langsung lanjut dengan akun Google UGM milikmu.',
                    )}
              </p>
            </div>

            <ul className="divide-y divide-white/10 border-y border-white/10">
              {SANCTUARY_PILLARS.map(({ key, Icon, titleKey, titleFallback, descKey, descFallback }) => (
                <li key={key} className="flex items-start gap-3.5 py-4">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#071A42]/70 text-[#FFCA40]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-white">
                      {t(titleKey, titleFallback)}
                    </p>
                    <p className="text-xs leading-relaxed text-white/60">
                      {t(descKey, descFallback)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <p className="text-xs text-white/55">
              {t('auth.shell.crisis_prefix', 'Butuh bantuan darurat sekarang?')}{' '}
              <a
                href={EMERGENCY_DISPATCH.telHref}
                className={`rounded-sm font-medium text-white/85 tabular-nums underline decoration-white/25 underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:decoration-[#FFCA40]/60 transition-colors ${FOCUS_RING}`}
              >
                {EMERGENCY_DISPATCH.displayPhone}
              </a>
              <span className="mx-1.5 text-white/35" aria-hidden="true">·</span>
              <a
                href={SEJIWA.telHref}
                className={`rounded-sm font-medium text-white/85 tabular-nums underline decoration-white/25 underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#FFCA40] [@media(hover:hover)_and_(pointer:fine)]:hover:decoration-[#FFCA40]/60 transition-colors ${FOCUS_RING}`}
              >
                {SEJIWA.shortLabel}
              </a>
            </p>
          </aside>

          {/* Architectural Auth Card Column */}
          <div className="flex flex-col items-center lg:col-span-7 lg:items-end">
            {/* Compact Mobile Header */}
            <div className="mb-5 flex w-full max-w-lg items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#FFCA40]/30 bg-[#071A42]/90">
                <Image
                  src="/UGM_Lambang.png"
                  alt="UGM"
                  width={26}
                  height={26}
                  className="h-6 w-6 object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-tight text-white">UGM-AICare</p>
                <p className="truncate text-xs text-white/60">
                  {t('auth.shell.mobile_tagline', 'Pendamping Kesehatan Mental Mahasiswa UGM')}
                </p>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
              className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-[#04112E]/92 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]"
            >
              <div
                aria-hidden="true"
                className="h-px w-full bg-linear-to-r from-transparent via-[#FFCA40]/45 to-transparent"
              />

              <div className="p-6 sm:p-8">
                {/* Segmented Mode Switcher */}
                <nav
                  aria-label={t('auth.tabs.nav_label', 'Mode autentikasi')}
                  className="mb-6 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#071A42]/85 p-1"
                >
                  <Link
                    href="/signin"
                    aria-current={isSignIn ? 'page' : undefined}
                    className={`flex min-h-10 items-center justify-center rounded-lg text-sm transition-[background-color,color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                      isSignIn
                        ? 'bg-[#FFCA40] font-semibold text-[#001D58]'
                        : 'font-medium text-white/70 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white'
                    } ${FOCUS_RING}`}
                  >
                    {t('auth.tabs.signin', 'Masuk')}
                  </Link>
                  <Link
                    href="/signup"
                    aria-current={!isSignIn ? 'page' : undefined}
                    className={`flex min-h-10 items-center justify-center rounded-lg text-sm transition-[background-color,color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                      !isSignIn
                        ? 'bg-[#FFCA40] font-semibold text-[#001D58]'
                        : 'font-medium text-white/70 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white'
                    } ${FOCUS_RING}`}
                  >
                    {t('auth.tabs.signup', 'Daftar')}
                  </Link>
                </nav>

                {children}
              </div>
            </motion.div>

            {/* Mobile Crisis Footnote */}
            <p className="mt-5 w-full max-w-lg text-center text-xs text-white/55 lg:hidden">
              {t('auth.shell.crisis_prefix', 'Butuh bantuan darurat sekarang?')}{' '}
              <a
                href={EMERGENCY_DISPATCH.telHref}
                className={`rounded-sm font-medium text-white/80 tabular-nums underline decoration-white/25 underline-offset-4 ${FOCUS_RING}`}
              >
                {EMERGENCY_DISPATCH.displayPhone}
              </a>
              <span className="mx-1.5 text-white/35" aria-hidden="true">·</span>
              <a
                href={SEJIWA.telHref}
                className={`rounded-sm font-medium text-white/80 tabular-nums underline decoration-white/25 underline-offset-4 ${FOCUS_RING}`}
              >
                {SEJIWA.shortLabel}
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
