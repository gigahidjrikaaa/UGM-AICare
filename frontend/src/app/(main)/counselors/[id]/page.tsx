'use client';

/**
 * Counselor public profile (student-facing).
 *
 * Everything a student needs to decide whether — and with whom — to book:
 * photo, specialization, bio, credentials, languages, experience, rating,
 * and a direct path into the booking flow. Data comes from the public
 * counselor endpoint (/api/v1/appointments/counselors/{id}); no personal
 * contact details or internal schedules are exposed.
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  FiArrowLeft,
  FiAward,
  FiCalendar,
  FiGlobe,
  FiStar,
  FiBriefcase,
} from 'react-icons/fi';
import { FOCUS_RING } from '@/components/ui/a11y';
import UserAvatar from '@/components/ui/profile/UserAvatar';
import { useI18n } from '@/i18n/I18nProvider';
import { getCounselorById, type Counselor } from '@/lib/appointments-api';

const HONORIFIC_PATTERN = /^(dr|drg|drs|dra|prof|ir|h|hj|kh|ust|ns|apt)\.?$/i;

const formatFee = (fee: number | null | undefined) =>
  fee == null ? null : `Rp ${fee.toLocaleString('id-ID')}`;

/**
 * Returns a human-friendly short name preserving leading academic/clinical
 * honorifics so booking CTAs never render awkward labels like "Book with Dr.".
 */
function getCounselorShortName(fullName: string): string {
  const cleaned = fullName.trim().replace(/,+$/, '');
  if (!cleaned) return '';
  const tokens = cleaned.split(/\s+/);
  const prefix: string[] = [];
  let idx = 0;
  while (idx < tokens.length - 1 && HONORIFIC_PATTERN.test(tokens[idx])) {
    prefix.push(tokens[idx]);
    idx += 1;
  }
  const firstName = (tokens[idx] ?? '').replace(/,+$/, '');
  return [...prefix, firstName].filter(Boolean).join(' ') || cleaned;
}

export default function CounselorProfilePage() {
  const { t } = useI18n();
  const params = useParams<{ id: string }>();
  const counselorId = Number(params?.id);

  const isInvalidId = !Number.isFinite(counselorId);
  const [state, setState] = useState<{
    id: number;
    counselor: Counselor | null;
    hasError: boolean;
  } | null>(null);

  useEffect(() => {
    if (isInvalidId) {
      return;
    }
    let cancelled = false;
    getCounselorById(counselorId)
      .then((data) => {
        if (!cancelled) {
          setState({ id: counselorId, counselor: data, hasError: false });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ id: counselorId, counselor: null, hasError: true });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [counselorId, isInvalidId]);

  const loading = !isInvalidId && state?.id !== counselorId;
  const counselor = state?.id === counselorId ? state.counselor : null;
  const hasError = isInvalidId || (state?.id === counselorId && state.hasError);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="inline-block h-12 w-12 animate-spin rounded-full border-b-2 border-[#FFCA40]" />
      </div>
    );
  }

  if (hasError || !counselor) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-32 pb-16 text-center">
        <p className="text-white/75">{t('counselor_profile.not_found')}</p>
        <Link
          href="/appointments"
          className={`mt-6 inline-flex items-center gap-2 rounded-full bg-[#FFCA40] px-6 py-2 text-sm font-semibold text-[#001D58] transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#ffd45c] ${FOCUS_RING}`}
        >
          <FiArrowLeft className="h-4 w-4" aria-hidden="true" />{' '}
          {t('counselor_profile.back_to_appointments')}
        </Link>
      </div>
    );
  }

  const fee = formatFee(counselor.consultation_fee);
  const languages = (counselor.languages ?? []).filter(Boolean);
  const shortName = getCounselorShortName(counselor.name);

  return (
    <div className="mx-auto max-w-4xl px-4 pt-24 pb-16">
      <Link
        href="/appointments"
        className={`inline-flex items-center gap-2 rounded-md text-sm text-white/65 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-[#FFCA40] ${FOCUS_RING}`}
      >
        <FiArrowLeft className="h-4 w-4" aria-hidden="true" />{' '}
        {t('counselor_profile.back_to_appointments')}
      </Link>

      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
        className="mt-6 rounded-3xl border border-white/10 bg-linear-to-br from-white/10 to-white/5 p-8 shadow-2xl backdrop-blur"
      >
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="relative h-28 w-28 shrink-0 rounded-full overflow-hidden border-2 border-[#FFCA40]/40 bg-white/10">
            <UserAvatar
              src={counselor.image_url}
              name={counselor.name}
              initialsClassName="text-4xl"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-bold text-white">{counselor.name}</h1>
            <p className="mt-1 text-sm text-white/70">
              {counselor.specialization || t('counselor_profile.default_specialization')}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              {counselor.is_available ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-green-500/30 bg-green-500/15 px-3 py-1 font-medium text-green-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-400" />
                  {t('counselor_profile.available')}
                </span>
              ) : (
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-medium text-white/65">
                  {t('counselor_profile.unavailable')}
                </span>
              )}
              {(counselor.rating ?? 0) > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFCA40]/30 bg-[#FFCA40]/10 px-3 py-1 font-medium text-[#FFCA40]">
                  <FiStar className="h-3 w-3" aria-hidden="true" />
                  {Number(counselor.rating).toFixed(1)}
                  <span className="text-white/65">({counselor.total_reviews ?? 0})</span>
                </span>
              )}
              {counselor.years_of_experience != null && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-white/75">
                  <FiBriefcase className="h-3 w-3" aria-hidden="true" />
                  {t('counselor_profile.years_exp').replace(
                    '{years}',
                    String(counselor.years_of_experience),
                  )}
                </span>
              )}
              {fee && (
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-white/75">
                  {t('counselor_profile.per_session').replace('{fee}', fee)}
                </span>
              )}
            </div>
          </div>
          {counselor.is_available && (
            <Link
              href={`/appointments/book?counselor=${counselor.id}`}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full bg-[#FFCA40] px-6 py-3 text-sm font-semibold text-[#001D58] shadow-lg transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#ffd45c] ${FOCUS_RING}`}
            >
              <FiCalendar className="h-4 w-4" aria-hidden="true" />
              {t('counselor_profile.book_with').replace('{name}', shortName)}
            </Link>
          )}
        </div>
      </motion.header>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur">
            <h2 className="text-lg font-semibold text-white">{t('counselor_profile.about')}</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              {counselor.bio || t('counselor_profile.no_bio')}
            </p>
          </section>

          {(counselor.education?.length ?? 0) > 0 && (
            <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
                <FiAward className="h-5 w-5 text-[#FFCA40]" aria-hidden="true" />
                {t('counselor_profile.education')}
              </h2>
              <ul className="mt-4 space-y-3">
                {counselor.education!.map((entry, index) => (
                  <li
                    key={`education-${index}`}
                    className="rounded-xl border border-white/10 bg-white/5 p-4"
                  >
                    <p className="text-sm font-semibold text-white">
                      {entry.degree || t('counselor_profile.degree_fallback')}
                      {entry.year ? (
                        <span className="ml-2 text-xs font-normal text-white/65">{entry.year}</span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-xs text-white/65">
                      {[entry.institution, entry.field_of_study].filter(Boolean).join(' · ')}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(counselor.certifications?.length ?? 0) > 0 && (
            <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
                <FiAward className="h-5 w-5 text-[#FFCA40]" aria-hidden="true" />
                {t('counselor_profile.certifications')}
              </h2>
              <ul className="mt-4 space-y-3">
                {counselor.certifications!.map((entry, index) => (
                  <li
                    key={`certification-${index}`}
                    className="rounded-xl border border-white/10 bg-white/5 p-4"
                  >
                    <p className="text-sm font-semibold text-white">
                      {entry.name || t('counselor_profile.cert_fallback')}
                      {entry.year ? (
                        <span className="ml-2 text-xs font-normal text-white/65">{entry.year}</span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-xs text-white/65">{entry.issuing_organization}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur">
            <h2 className="text-lg font-semibold text-white">
              {t('counselor_profile.at_a_glance')}
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wide text-white/65">
                  {t('counselor_profile.specialization')}
                </dt>
                <dd className="mt-0.5 text-white/85">
                  {counselor.specialization || t('counselor_profile.general_practice')}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-white/65">
                  {t('counselor_profile.languages')}
                </dt>
                <dd className="mt-0.5 flex items-center gap-1.5 text-white/85">
                  <FiGlobe className="h-3.5 w-3.5 text-white/65" aria-hidden="true" />
                  {languages.length > 0 ? languages.join(', ') : t('counselor_profile.not_listed')}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-white/65">
                  {t('counselor_profile.fee')}
                </dt>
                <dd className="mt-0.5 text-white/85">
                  {fee ?? t('counselor_profile.contact_clinic')}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-white/65">
                  {t('counselor_profile.availability')}
                </dt>
                <dd className="mt-0.5 text-white/85">
                  {counselor.is_available
                    ? t('counselor_profile.accepting')
                    : t('counselor_profile.not_accepting')}
                </dd>
              </div>
            </dl>
            {counselor.is_available && (
              <Link
                href={`/appointments/book?counselor=${counselor.id}`}
                className={`mt-5 flex w-full items-center justify-center gap-2 rounded-full border border-[#FFCA40]/40 bg-[#FFCA40]/10 px-4 py-2.5 text-sm font-semibold text-[#FFCA40] transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#FFCA40]/20 ${FOCUS_RING}`}
              >
                <FiCalendar className="h-4 w-4" aria-hidden="true" />
                {t('counselor_profile.schedule_session')}
              </Link>
            )}
          </section>

          <p className="px-2 text-xs leading-relaxed text-white/65">
            {t('counselor_profile.disclaimer')}
          </p>
        </aside>
      </div>
    </div>
  );
}
