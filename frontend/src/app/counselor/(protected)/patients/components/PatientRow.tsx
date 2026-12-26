'use client';

import { memo } from 'react';
import {
  FiCalendar,
  FiClock,
  FiEye,
  FiMail,
  FiMessageSquare,
  FiPhone,
  FiSend,
} from 'react-icons/fi';
import { formatPatientDate, severityColors, statusColors } from '../utils';
import type { Patient } from '../types';

interface PatientRowProps {
  patient: Patient;
  onOpenCases: (userHash: string) => void;
  onViewPatient: (userHash: string) => void;
}

const PatientRow = memo(function PatientRow({
  patient,
  onOpenCases,
  onViewPatient,
}: PatientRowProps) {
  return (
    <tr className="hover:bg-white/5 transition-colors group">
      <td className="px-6 py-5">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#FFCA40]/20 flex items-center justify-center shrink-0 border border-[#FFCA40]/30 shadow-inner">
            <span className="text-[#FFCA40] font-bold text-lg">
              {patient.user_email
                ? patient.user_email.charAt(0).toUpperCase()
                : patient.user_hash.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">
              {patient.user_email || 'Anonymous User'}
            </div>
            <div
              className="text-xs text-white/50 font-mono mt-1 truncate max-w-50"
              title={patient.user_hash}
            >
              {patient.user_hash}
            </div>
          </div>
        </div>
      </td>
      <td className="px-6 py-5 text-center whitespace-nowrap">
        <span
          className={`px-3 py-1.5 rounded-md text-xs font-medium border ${statusColors[patient.status]}`}
        >
          {patient.status.charAt(0).toUpperCase() + patient.status.slice(1)}
        </span>
      </td>
      <td className="px-6 py-5 text-center whitespace-nowrap">
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5">
            <FiCalendar className="w-3.5 h-3.5 text-[#FFCA40]" />
            <span className="text-sm font-medium text-white/90">{patient.total_cases}</span>
          </div>
          {patient.active_cases > 0 && (
            <span className="text-[10px] uppercase tracking-wider font-semibold text-orange-300">
              {patient.active_cases} active
            </span>
          )}
        </div>
      </td>
      <td className="px-6 py-5 text-center whitespace-nowrap">
        <span
          className={`px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wide ${severityColors[patient.highest_severity] || 'bg-gray-500/20 text-gray-300'}`}
        >
          {patient.highest_severity}
        </span>
      </td>
      <td className="px-6 py-5 whitespace-nowrap">
        <div className="flex items-center justify-center gap-3">
          {patient.user_phone ? (
            <a
              href={`https://wa.me/${patient.user_phone.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 hover:border-green-500/40 rounded-lg text-green-400 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-sm group/btn"
              title={`WhatsApp: ${patient.user_phone}`}
            >
              <FiMessageSquare className="w-4 h-4 group-hover/btn:scale-110 transition-transform" />
            </a>
          ) : (
            <div className="p-2 bg-white/5 rounded-lg text-white/20 border border-transparent cursor-not-allowed">
              <FiMessageSquare className="w-4 h-4" />
            </div>
          )}

          {patient.telegram_username ? (
            <a
              href={`https://t.me/${patient.telegram_username.replace('@', '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 hover:border-blue-500/40 rounded-lg text-blue-400 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-sm group/btn"
              title={`Telegram: @${patient.telegram_username}`}
            >
              <FiSend className="w-4 h-4 group-hover/btn:scale-110 transition-transform -ml-0.5" />
            </a>
          ) : (
            <div className="p-2 bg-white/5 rounded-lg text-white/20 border border-transparent cursor-not-allowed">
              <FiSend className="w-4 h-4 -ml-0.5" />
            </div>
          )}

          {patient.user_email ? (
            <a
              href={`mailto:${patient.user_email}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 bg-white/10 hover:bg-white/20 border border-white/20 hover:border-white/40 rounded-lg text-white/90 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-sm group/btn"
              title={`Email: ${patient.user_email}`}
            >
              <FiMail className="w-4 h-4 group-hover/btn:scale-110 transition-transform" />
            </a>
          ) : (
            <div className="p-2 bg-white/5 rounded-lg text-white/20 border border-transparent cursor-not-allowed">
              <FiMail className="w-4 h-4" />
            </div>
          )}

          {patient.user_phone ? (
            <a
              href={`tel:${patient.user_phone}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 bg-white/10 hover:bg-white/20 border border-white/20 hover:border-white/40 rounded-lg text-white/90 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-sm group/btn"
              title={`Call: ${patient.user_phone}`}
            >
              <FiPhone className="w-4 h-4 group-hover/btn:scale-110 transition-transform" />
            </a>
          ) : (
            <div className="p-2 bg-white/5 rounded-lg text-white/20 border border-transparent cursor-not-allowed">
              <FiPhone className="w-4 h-4" />
            </div>
          )}
        </div>
      </td>
      <td className="px-6 py-5 whitespace-nowrap">
        <div className="flex items-center gap-2 text-sm text-white/70">
          <div className="p-1.5 bg-white/5 rounded-md">
            <FiClock className="w-3.5 h-3.5" />
          </div>
          {formatPatientDate(patient.last_case_date)}
        </div>
      </td>
      <td className="px-6 py-5 whitespace-nowrap text-right">
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => onOpenCases(patient.user_hash)}
            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-medium text-white/80 hover:text-white transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-sm flex items-center gap-1.5"
          >
            <FiCalendar className="w-3.5 h-3.5" />
            Cases
          </button>
          <button
            onClick={() => onViewPatient(patient.user_hash)}
            className="px-3 py-1.5 bg-[#FFCA40]/20 hover:bg-[#FFCA40]/30 border border-[#FFCA40]/30 rounded-lg text-xs font-medium text-[#FFCA40] transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-sm flex items-center gap-1.5"
          >
            <FiEye className="w-3.5 h-3.5" />
            View
          </button>
        </div>
      </td>
    </tr>
  );
});

export default PatientRow;
