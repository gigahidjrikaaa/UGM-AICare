'use client';

import { FiMail, FiPhone, FiSend, FiUser } from 'react-icons/fi';
import { formatDate, patientStatusColors, severityColors } from '../constants';
import type { PatientProfile } from '../types';

interface PatientHeaderCardProps {
  patientHash: string;
  patientProfile: PatientProfile | null;
  casesLoading: boolean;
  studentUserId: number | null;
  onOpenEmailModal: () => void;
}

export default function PatientHeaderCard({
  patientHash,
  patientProfile,
  casesLoading,
  studentUserId,
  onOpenEmailModal,
}: PatientHeaderCardProps) {
  return (
    <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-6 md:p-8">
      {!patientProfile && casesLoading ? (
        <div className="flex items-start gap-6 animate-pulse">
          <div className="w-20 h-20 rounded-full bg-white/10"></div>
          <div className="flex-1 space-y-4">
            <div className="h-8 bg-white/10 rounded w-1/3"></div>
            <div className="h-4 bg-white/10 rounded w-1/4"></div>
            <div className="flex gap-4 mt-4">
              <div className="h-6 w-16 bg-white/10 rounded-full"></div>
              <div className="h-6 w-16 bg-white/10 rounded-full"></div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="w-20 h-20 rounded-full bg-[#FFCA40]/20 flex items-center justify-center shrink-0 border border-[#FFCA40]/30">
            <span className="text-3xl text-[#FFCA40] font-semibold">
              {patientProfile?.user_email
                ? patientProfile.user_email.charAt(0).toUpperCase()
                : patientProfile?.user_hash?.charAt(0).toUpperCase() || '?'}
            </span>
          </div>

          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold text-white">
                {patientProfile?.user_email || 'Anonymous Patient'}
              </h1>
              {patientProfile && (
                <>
                  <span
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border ${patientStatusColors[patientProfile.status]}`}
                  >
                    {patientProfile.status.toUpperCase()}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border ${severityColors[patientProfile.highest_severity]}`}
                  >
                    {patientProfile.highest_severity.toUpperCase()} RISK
                  </span>
                </>
              )}
            </div>

            <div className="text-sm text-white/50 font-mono mb-4 flex items-center gap-2">
              <FiUser className="w-3.5 h-3.5" />
              {patientHash}
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-4 text-sm text-white/70">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-white">
                    {patientProfile?.total_cases || 0}
                  </span>{' '}
                  Total Cases
                </div>
                <div className="w-1 h-1 rounded-full bg-white/20"></div>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-[#FFCA40]">
                    {patientProfile?.active_cases || 0}
                  </span>{' '}
                  Active
                </div>
                <div className="w-1 h-1 rounded-full bg-white/20"></div>
                <div className="flex items-center gap-1.5">
                  First Seen: {formatDate(patientProfile?.first_seen)}
                </div>
              </div>

              <div className="h-6 w-px bg-white/10 hidden md:block"></div>

              <div className="flex items-center gap-2">
                {studentUserId != null && (
                  <button
                    type="button"
                    onClick={onOpenEmailModal}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#FFCA40]/40 bg-[#FFCA40]/10 px-3 py-2 text-xs font-semibold text-[#FFCA40] transition hover:bg-[#FFCA40]/20"
                    title="Kirim email ke mahasiswa"
                  >
                    <FiMail className="w-4 h-4" /> Email
                  </button>
                )}
                {patientProfile?.user_email && (
                  <a
                    href={`mailto:${patientProfile.user_email}`}
                    className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-white/70 hover:text-white transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
                    title="Email"
                  >
                    <FiMail className="w-4 h-4" />
                  </a>
                )}
                {patientProfile?.user_phone && (
                  <a
                    href={`https://wa.me/${patientProfile.user_phone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-white/70 hover:text-white transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
                    title="WhatsApp"
                  >
                    <FiPhone className="w-4 h-4" />
                  </a>
                )}
                {patientProfile?.telegram_username && (
                  <a
                    href={`https://t.me/${patientProfile.telegram_username.replace('@', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-white/70 hover:text-white transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
                    title="Telegram"
                  >
                    <FiSend className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
